// Rewrites 3MF metadata that must reference the converted U1 project.
//
// Geometry and model data remain unchanged whenever possible.

const MULTI_PLATE_GRID_FACTOR = 1.2;

function buildFilamentIdMapping(filaments) {
  const idMapping = {};

  filaments.forEach((f, i) => {
    idMapping[f.id] = String(i + 1);
  });

  return idMapping;
}

async function rewriteSliceInfoConfig(
  sliceEntry,
  idMapping,
  newColors,
  newTypes
) {
  if (!sliceEntry) return null;

  let sliceXml = await sliceEntry.async('string');

  sliceXml = sliceXml.replace(
    /key="printer_model_id"\s+value="[^"]*"/g,
    'key="printer_model_id" value="Snapmaker U1"'
  );

  const doc = parseXml(sliceXml);
  const parent = doc.querySelector('plate') || doc.documentElement;

  let counter = 1;

  const existingNodes = Array.from(
    parent.querySelectorAll('filament')
  );

  existingNodes.forEach(node => {
    const oldId = node.getAttribute('id');

    if (idMapping[oldId] !== undefined) {
      node.setAttribute('id', String(counter));
      node.setAttribute('color', newColors[counter - 1]);
      node.setAttribute('type', newTypes[counter - 1]);
      counter++;
    } else {
      node.parentNode.removeChild(node);
    }
  });

  return serializeXml(doc);
}

async function rewriteModelSettingsConfig(
  modelEntry,
  idMapping,
  targetFilamentCount = TARGET_FILAMENTS
) {
  if (!modelEntry) return null;

  const modelXml = await modelEntry.async('string');
  const doc = parseXml(modelXml);

  doc.querySelectorAll('metadata[key="extruder"]').forEach(meta => {
    const oldVal = meta.getAttribute('value');

    if (idMapping[oldVal] !== undefined) {
      meta.setAttribute('value', idMapping[oldVal]);
    }
  });

  doc.querySelectorAll(
    'plate metadata[key="filament_maps"]'
  ).forEach(meta => {
    meta.setAttribute(
      'value',
      Array.from(
        { length: targetFilamentCount },
        () => '1'
      ).join(' ')
    );
  });

  doc.querySelectorAll(
    'plate metadata[key="filament_volume_maps"]'
  ).forEach(meta => {
    meta.parentNode?.removeChild(meta);
  });

  return serializeXml(doc);
}

// -----------------------------------------------------------------------------
// Multi-plate positioning
// -----------------------------------------------------------------------------

function roundMultiPlateNumber(value, digits = 6) {
  if (!Number.isFinite(value)) return null;

  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function readDirectMetadataValue(parentNode, key) {
  if (!parentNode || !key) return null;

  const nodes = Array.from(
    parentNode.querySelectorAll(':scope > metadata')
  );

  const node = nodes.find(
    metadata => metadata.getAttribute('key') === key
  );

  return node?.getAttribute('value') ?? null;
}

function parsePrintableAreaPoint(value) {
  if (Array.isArray(value) && value.length >= 2) {
    const x = Number(value[0]);
    const y = Number(value[1]);

    return Number.isFinite(x) && Number.isFinite(y)
      ? { x, y }
      : null;
  }

  if (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value)
  ) {
    const x = Number(value.x);
    const y = Number(value.y);

    return Number.isFinite(x) && Number.isFinite(y)
      ? { x, y }
      : null;
  }

  const numbers = String(value ?? '')
    .match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi);

  if (!numbers || numbers.length < 2) return null;

  const x = Number(numbers[0]);
  const y = Number(numbers[1]);

  return Number.isFinite(x) && Number.isFinite(y)
    ? { x, y }
    : null;
}

function parsePrintableArea(value) {
  const rawPoints = Array.isArray(value)
    ? value
    : [value];

  const points = rawPoints
    .map(parsePrintableAreaPoint)
    .filter(Boolean);

  if (points.length < 2) return null;

  const xs = points.map(point => point.x);
  const ys = points.map(point => point.y);

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const width = maxX - minX;
  const height = maxY - minY;

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return null;
  }

  return {
    minX,
    maxX,
    minY,
    maxY,

    width,
    height,

    centerX: minX + width / 2,
    centerY: minY + height / 2,

    gridStepX: width * MULTI_PLATE_GRID_FACTOR,
    gridStepY: height * MULTI_PLATE_GRID_FACTOR,
  };
}

function parse3mfTransform(value) {
  const values = String(value || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(Number);

  if (
    values.length !== 12 ||
    values.some(number => !Number.isFinite(number))
  ) {
    return null;
  }

  return values;
}

function serialize3mfTransform(values) {
  return values
    .map(value => {
      if (!Number.isFinite(value)) return '0';

      const rounded = roundMultiPlateNumber(value, 8);

      return Object.is(rounded, -0)
        ? '0'
        : String(rounded);
    })
    .join(' ');
}

function buildModelBuildItemIndex(modelDoc) {
  const byObjectId = new Map();

  modelDoc.querySelectorAll('build > item').forEach(itemNode => {
    const objectId = itemNode.getAttribute('objectid');

    if (!objectId) return;

    if (!byObjectId.has(objectId)) {
      byObjectId.set(objectId, []);
    }

    byObjectId.get(objectId).push(itemNode);
  });

  return byObjectId;
}

function createMultiPlatePositioningReport(
  project,
  sourceArea,
  targetArea,
  plateCount
) {
  return {
    enabled: project?.options?.fixMultiPlatePositioning !== false,
    detected: plateCount > 1,
    applied: false,
    reason: '',

    plateCount,
    adjustedPlateCount: 0,
    adjustedInstanceCount: 0,
    unresolvedInstanceCount: 0,
    skippedInstanceCount: 0,
    skippedPlateCount: 0,

    gridFactor: MULTI_PLATE_GRID_FACTOR,

    centerOffset:
      sourceArea && targetArea
        ? {
            x: roundMultiPlateNumber(
              targetArea.centerX - sourceArea.centerX
            ),

            y: roundMultiPlateNumber(
              targetArea.centerY - sourceArea.centerY
            ),
          }
        : null,

    gridDifference:
      sourceArea && targetArea
        ? {
            x: roundMultiPlateNumber(
              targetArea.gridStepX - sourceArea.gridStepX
            ),

            y: roundMultiPlateNumber(
              targetArea.gridStepY - sourceArea.gridStepY
            ),
          }
        : null,

    source: sourceArea
      ? {
          printerModel:
            String(
              project?.original?.settings?.printer_model ||
              project?.original?.settings?.printer_settings_id ||
              ''
            ),

          minX: roundMultiPlateNumber(sourceArea.minX),
          maxX: roundMultiPlateNumber(sourceArea.maxX),
          minY: roundMultiPlateNumber(sourceArea.minY),
          maxY: roundMultiPlateNumber(sourceArea.maxY),

          width: roundMultiPlateNumber(sourceArea.width),
          height: roundMultiPlateNumber(sourceArea.height),

          gridStepX:
            roundMultiPlateNumber(sourceArea.gridStepX),

          gridStepY:
            roundMultiPlateNumber(sourceArea.gridStepY),
        }
      : null,

    target: targetArea
      ? {
          printerModel:
            String(
              project?.u1?.settings?.printer_model ||
              project?.u1?.settings?.printer_settings_id ||
              'Snapmaker U1'
            ),

          minX: roundMultiPlateNumber(targetArea.minX),
          maxX: roundMultiPlateNumber(targetArea.maxX),
          minY: roundMultiPlateNumber(targetArea.minY),
          maxY: roundMultiPlateNumber(targetArea.maxY),

          width: roundMultiPlateNumber(targetArea.width),
          height: roundMultiPlateNumber(targetArea.height),

          gridStepX:
            roundMultiPlateNumber(targetArea.gridStepX),

          gridStepY:
            roundMultiPlateNumber(targetArea.gridStepY),
        }
      : null,

    grid: {
      minColumn: null,
      maxColumn: null,
      minRow: null,
      maxRow: null,
      detectedCells: 0,
    },

    movement: {
      maxAbsDeltaX: 0,
      maxAbsDeltaY: 0,
    },

    problemPlateIds: [],
    warnings: [],
    durationMs: 0,
  };
}

function addMultiPlateCompatibilityWarning(
  project,
  report,
  warning
) {
  if (!warning) return;

  report.warnings.push(warning);

  project.compatibility = {
    ...(project.compatibility || {}),

    warnings: [
      ...(project.compatibility?.warnings || []),
      warning,
    ],

    actions: [
      ...(project.compatibility?.actions || []),
    ],
  };
}

function addMultiPlateCompatibilityAction(
  project,
  report
) {
  const action = {
    id: 'fix-multi-plate-positioning',
    type: 'rewrite-model-transforms',

    reason:
      'Multi-plate object positions were adjusted from the source printer grid to the Snapmaker U1 grid.',

    plateCount: report.plateCount,
    adjustedPlateCount: report.adjustedPlateCount,
    adjustedInstanceCount: report.adjustedInstanceCount,

    sourceBed:
      report.source
        ? `${report.source.width} × ${report.source.height} mm`
        : null,

    targetBed:
      report.target
        ? `${report.target.width} × ${report.target.height} mm`
        : null,
  };

  project.compatibility = {
    ...(project.compatibility || {}),

    warnings: [
      ...(project.compatibility?.warnings || []),
    ],

    actions: [
      ...(project.compatibility?.actions || []),
      action,
    ],
  };
}

function rewriteMultiPlateModel(project) {
  const startedAt = performance.now();

  const modelSettingsStr =
    project?.original?.modelSettingsStr;

  const modelStr =
    project?.model?.modelStr;

  const sourceArea = parsePrintableArea(
    project?.original?.settings?.printable_area
  );

  const targetArea = parsePrintableArea(
    project?.u1?.settings?.printable_area
  );

  let plateCount = 0;

  if (modelSettingsStr) {
    const countDoc = parseXml(modelSettingsStr);

    plateCount = countDoc.querySelectorAll('plate').length;
  }

  const report = createMultiPlatePositioningReport(
    project,
    sourceArea,
    targetArea,
    plateCount
  );

  const finish = modified3DModel => {
    report.durationMs = roundMultiPlateNumber(
      performance.now() - startedAt,
      3
    );

    project.analysis = {
      ...(project.analysis || {}),
      multiPlatePositioning: report,
    };

    return {
      modified3DModel,
      multiPlatePositioning: report,
    };
  };

  if (plateCount <= 1) {
    report.reason = 'single-plate-project';
    return finish(null);
  }

  if (project?.options?.fixMultiPlatePositioning === false) {
    report.reason = 'disabled-by-user';
    return finish(null);
  }

  if (!modelSettingsStr) {
    report.reason = 'missing-model-settings';

    addMultiPlateCompatibilityWarning(
      project,
      report,
      'Multi-plate positioning was skipped because Metadata/model_settings.config is missing.'
    );

    return finish(null);
  }

  if (!modelStr) {
    report.reason = 'missing-3d-model';

    addMultiPlateCompatibilityWarning(
      project,
      report,
      'Multi-plate positioning was skipped because 3D/3dmodel.model is missing.'
    );

    return finish(null);
  }

  if (!sourceArea) {
    report.reason = 'invalid-source-printable-area';

    addMultiPlateCompatibilityWarning(
      project,
      report,
      'Multi-plate positioning was skipped because the source printable_area could not be read.'
    );

    return finish(null);
  }

  if (!targetArea) {
    report.reason = 'invalid-target-printable-area';

    addMultiPlateCompatibilityWarning(
      project,
      report,
      'Multi-plate positioning was skipped because the target U1 printable_area could not be read.'
    );

    return finish(null);
  }

  const centerDifferenceX =
    targetArea.centerX - sourceArea.centerX;

  const centerDifferenceY =
    targetArea.centerY - sourceArea.centerY;

  const gridDifferenceX =
    targetArea.gridStepX - sourceArea.gridStepX;

  const gridDifferenceY =
    targetArea.gridStepY - sourceArea.gridStepY;

  if (
    Math.abs(centerDifferenceX) < 0.000001 &&
    Math.abs(centerDifferenceY) < 0.000001 &&
    Math.abs(gridDifferenceX) < 0.000001 &&
    Math.abs(gridDifferenceY) < 0.000001
  ) {
    report.reason = 'source-and-target-positioning-identical';
    return finish(null);
  }

  const modelSettingsDoc = parseXml(modelSettingsStr);
  const modelDoc = parseXml(modelStr);

  const buildItemsByObjectId =
    buildModelBuildItemIndex(modelDoc);

  const detectedCells = new Set();
  const detectedColumns = [];
  const detectedRows = [];

  let adjustedPlateCount = 0;
  let adjustedInstanceCount = 0;
  let unresolvedInstanceCount = 0;
  let skippedInstanceCount = 0;
  let skippedPlateCount = 0;

  let maxAbsDeltaX = 0;
  let maxAbsDeltaY = 0;

  const problemPlateIds = [];

  const plateNodes = Array.from(
    modelSettingsDoc.querySelectorAll('plate')
  );

  for (let plateIndex = 0; plateIndex < plateNodes.length; plateIndex++) {
    const plateNode = plateNodes[plateIndex];

    const plateId =
      readDirectMetadataValue(plateNode, 'plater_id') ||
      String(plateIndex + 1);

    const instanceNodes = Array.from(
      plateNode.querySelectorAll(':scope > model_instance')
    );

    if (!instanceNodes.length) {
      continue;
    }

    const linkedInstances = [];
    let plateUnresolvedInstanceCount = 0;

    for (const instanceNode of instanceNodes) {
      const objectId =
        readDirectMetadataValue(instanceNode, 'object_id');

      const rawInstanceId =
        readDirectMetadataValue(instanceNode, 'instance_id');

      const instanceId = Number(rawInstanceId);

      const objectBuildItems =
        objectId
          ? buildItemsByObjectId.get(objectId)
          : null;

      const buildItem =
        objectBuildItems &&
        Number.isInteger(instanceId) &&
        instanceId >= 0
          ? objectBuildItems[instanceId]
          : null;

      const transform = buildItem
        ? parse3mfTransform(
            buildItem.getAttribute('transform')
          )
        : null;

      if (!buildItem || !transform) {
        plateUnresolvedInstanceCount++;
        continue;
      }

      const sourceX = transform[9];
      const sourceY = transform[10];

      const column = Math.round(
        (sourceX - sourceArea.centerX) /
        sourceArea.gridStepX
      );

      const row = Math.round(
        (sourceArea.centerY - sourceY) /
        sourceArea.gridStepY
      );

      linkedInstances.push({
        buildItem,
        transform,
        column,
        row,
      });
    }

    // A plate must never be adjusted only partially.
    //
    // If even one instance cannot be linked safely, leave every instance
    // on that plate unchanged.
    if (plateUnresolvedInstanceCount > 0) {
      unresolvedInstanceCount += plateUnresolvedInstanceCount;
      skippedInstanceCount += instanceNodes.length;
      skippedPlateCount++;
      problemPlateIds.push(String(plateId));
      continue;
    }

    if (!linkedInstances.length) {
      skippedInstanceCount += instanceNodes.length;
      skippedPlateCount++;
      problemPlateIds.push(String(plateId));
      continue;
    }

    const plateCells = new Set(
      linkedInstances.map(
        item => `${item.column}:${item.row}`
      )
    );

    // Every instance belonging to one plate must resolve to the same
    // source grid cell. If that is not true, leave the entire plate
    // unchanged instead of guessing.
    if (plateCells.size !== 1) {
      skippedInstanceCount += instanceNodes.length;
      skippedPlateCount++;
      problemPlateIds.push(String(plateId));
      continue;
    }

    const firstInstance = linkedInstances[0];

    const column = firstInstance.column;
    const row = firstInstance.row;

    detectedCells.add(`${column}:${row}`);
    detectedColumns.push(column);
    detectedRows.push(row);

    // Move the local source plate center to the target plate center,
    // then add the accumulated difference between both plate grids.
    //
    // Rotation, scale, Z and the relative arrangement of all objects
    // on the plate remain unchanged.
    const deltaX =
      centerDifferenceX +
      column * gridDifferenceX;

    const deltaY =
      centerDifferenceY -
      row * gridDifferenceY;

    maxAbsDeltaX = Math.max(
      maxAbsDeltaX,
      Math.abs(deltaX)
    );

    maxAbsDeltaY = Math.max(
      maxAbsDeltaY,
      Math.abs(deltaY)
    );

    if (
      Math.abs(deltaX) < 0.000001 &&
      Math.abs(deltaY) < 0.000001
    ) {
      continue;
    }

    for (const instance of linkedInstances) {
      instance.transform[9] += deltaX;
      instance.transform[10] += deltaY;

      instance.buildItem.setAttribute(
        'transform',
        serialize3mfTransform(instance.transform)
      );

      adjustedInstanceCount++;
    }

    adjustedPlateCount++;
  }

  report.adjustedPlateCount = adjustedPlateCount;
  report.adjustedInstanceCount = adjustedInstanceCount;
  report.unresolvedInstanceCount = unresolvedInstanceCount;
  report.skippedInstanceCount = skippedInstanceCount;
  report.skippedPlateCount = skippedPlateCount;

  report.grid = {
    minColumn:
      detectedColumns.length
        ? Math.min(...detectedColumns)
        : null,

    maxColumn:
      detectedColumns.length
        ? Math.max(...detectedColumns)
        : null,

    minRow:
      detectedRows.length
        ? Math.min(...detectedRows)
        : null,

    maxRow:
      detectedRows.length
        ? Math.max(...detectedRows)
        : null,

    detectedCells: detectedCells.size,
  };

  report.movement = {
    maxAbsDeltaX:
      roundMultiPlateNumber(maxAbsDeltaX),

    maxAbsDeltaY:
      roundMultiPlateNumber(maxAbsDeltaY),
  };

  report.problemPlateIds =
    Array.from(new Set(problemPlateIds));

  if (unresolvedInstanceCount > 0) {
    addMultiPlateCompatibilityWarning(
      project,
      report,
      `Multi-plate positioning found ${unresolvedInstanceCount} model instance${unresolvedInstanceCount === 1 ? '' : 's'} that could not be linked safely. Each affected plate was left completely unchanged.`
    );
  }

  if (skippedPlateCount > 0) {
    const platePreview = report.problemPlateIds
      .slice(0, 10)
      .join(', ');

    const suffix =
      report.problemPlateIds.length > 10
        ? ', …'
        : '';

    addMultiPlateCompatibilityWarning(
      project,
      report,
      `Multi-plate positioning skipped ${skippedPlateCount} plate${skippedPlateCount === 1 ? '' : 's'} containing ${skippedInstanceCount} model instance${skippedInstanceCount === 1 ? '' : 's'} because the complete plate could not be adjusted safely${platePreview ? `: ${platePreview}${suffix}` : '.'}`
    );
  }

  if (adjustedInstanceCount === 0) {
    report.reason =
      skippedPlateCount > 0
        ? 'no-safe-adjustments'
        : 'no-grid-offset-required';

    return finish(null);
  }

  report.applied = true;

  report.reason =
    skippedPlateCount > 0
      ? 'partially-applied'
      : 'applied';

  addMultiPlateCompatibilityAction(
    project,
    report
  );

  return finish(
    serializeXml(modelDoc)
  );
}

// -----------------------------------------------------------------------------
// Editable Bambu text
// -----------------------------------------------------------------------------

// Use a temporary local FontFace instead of accepting a canvas fallback as
// the requested font. 1024 px also avoids Firefox's large-font size limit.
async function measureU1TextAscent(fontName) {
  if (
    !fontName ||
    /[\x00-\x1f\x7f]/.test(fontName) ||
    typeof FontFace !== 'function' ||
    !document.fonts
  ) {
    return null;
  }

  let face;
  try {
    const alias =
      'U1TextMetric' + Math.random().toString(36).slice(2);
    const escaped = fontName.replace(/["\\]/g, '\\$&');
    face = new FontFace(alias, `local("${escaped}")`);

    await face.load();
    document.fonts.add(face);

    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return null;
    ctx.font = `1024px "${alias}"`;

    const ascent = ctx.measureText('ABC123').fontBoundingBoxAscent;
    return Number.isFinite(ascent) && ascent > 0
      ? ascent / 1024
      : null;
  } catch {
    return null;
  } finally {
    if (face) {
      try { document.fonts.delete(face); } catch { /* local font access blocked */ }
    }
  }
}

function getU1TextChildren(node, name) {
  return Array.from(node?.children || [])
    .filter(child => child.localName === name);
}

function getU1TextResource(modelDoc, id) {
  const resources = getU1TextChildren(
    modelDoc?.documentElement, 'resources'
  );

  const matches = resources.flatMap(node =>
    getU1TextChildren(node, 'object')
      .filter(object => object.getAttribute('id') === id)
  );

  return matches.length === 1 ? matches[0] : null;
}

function readU1TextMeshBounds(meshObject) {
  const meshes = getU1TextChildren(meshObject, 'mesh');
  const vertexLists = getU1TextChildren(meshes[0], 'vertices');
  if (meshes.length !== 1 || vertexLists.length !== 1) return null;

  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let count = 0;

  for (const vertex of vertexLists[0].children) {
    if (vertex.localName !== 'vertex') continue;

    const xyz = ['x', 'y', 'z'].map(axis => {
      const value = vertex.getAttribute(axis);
      return value === null || value.trim() === '' ? NaN : Number(value);
    });

    if (!xyz.every(Number.isFinite)) return null;

    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], xyz[i]);
      max[i] = Math.max(max[i], xyz[i]);
    }

    count++;
  }

  return count && min.every((value, i) => max[i] > value)
    ? { min, max }
    : null;
}

async function resolveU1TextMesh(
  zip, mainDoc, objectId, partId, modelCache
) {
  const parent = getU1TextResource(mainDoc, objectId);
  if (!parent) return null;

  // A directly stored single mesh is also valid.
  if (objectId === partId && getU1TextChildren(parent, 'mesh').length) {
    return readU1TextMeshBounds(parent);
  }

  const components = getU1TextChildren(parent, 'components');
  if (components.length !== 1) return null;

  const matches = getU1TextChildren(components[0], 'component')
    .filter(component => component.getAttribute('objectid') === partId);

  // A part ID alone is not unique across 3MF object files.
  if (matches.length !== 1) return null;

  const component = matches[0];
  const resource = await resolveU1TextComponentMesh(
    zip, mainDoc, component, modelCache
  );
  return readU1TextMeshBounds(resource);
}

async function resolveU1TextComponentMesh(
  zip, mainDoc, component, modelCache
) {
  const rawPath = component.getAttributeNS(
    'http://schemas.microsoft.com/3dmanufacturing/production/2015/06',
    'path'
  ) || component.getAttribute('p:path');

  let modelDoc = mainDoc;

  if (rawPath) {
    const path = rawPath.replace(/^\/+/, '');
    if (
      !path ||
      path.includes('\\') ||
      path.split('/').some(segment => segment === '..' || segment === '.') ||
      !path.startsWith('3D/')
    ) return null;

    if (!modelCache.has(path)) {
      const entry = zip.file(path);
      modelCache.set(path, entry ? (async () => {
        const doc = parseXml(await entry.async('string'));
        const root = doc.documentElement;

        return root?.localName === 'model' &&
          (!root.getAttribute('unit') || root.getAttribute('unit') === 'millimeter')
          ? doc
          : null;
      })() : Promise.resolve(null));
    }

    modelDoc = await modelCache.get(path);
  }

  return getU1TextResource(modelDoc, component.getAttribute('objectid'));
}

// Planar embedded text: compensate Orca's additional "From surface" distance
// using the actual model surface and the scale of the text in the build.
function getU1TextUniformTransform(node) {
  const value = node.getAttribute('transform');
  const matrix = value
    ? parse3mfTransform(value)
    : [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  if (!matrix) return null;

  const axes = [matrix.slice(0, 3), matrix.slice(3, 6), matrix.slice(6, 9)];
  const scale = Math.hypot(...axes[0]);
  if (!Number.isFinite(scale) || scale < 1e-8) return null;

  const unit = axes.map(axis => axis.map(value => value / scale));
  if (
    unit.some(axis => Math.abs(Math.hypot(...axis) - 1) > 1e-5) ||
    Math.abs(u1TextDot(unit[0], unit[1])) > 1e-5 ||
    Math.abs(u1TextDot(unit[0], unit[2])) > 1e-5 ||
    Math.abs(u1TextDot(unit[1], unit[2])) > 1e-5 ||
    u1TextDot(unit[0], u1TextCross(unit[1], unit[2])) < 0
  ) return null;

  return { axes, scale, unit, offset: matrix.slice(9) };
}

// Other model parts can be non-uniformly scaled. Invert their affine
// transformation without making assumptions about their scale or rotation.
function getU1TextAffineTransform(node) {
  const raw = node.getAttribute('transform');
  const matrix = raw
    ? parse3mfTransform(raw)
    : [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  if (!matrix) return null;
  const axes = [matrix.slice(0, 3), matrix.slice(3, 6), matrix.slice(6, 9)];
  const cross = [
    u1TextCross(axes[1], axes[2]),
    u1TextCross(axes[2], axes[0]),
    u1TextCross(axes[0], axes[1]),
  ];
  const det = u1TextDot(axes[0], cross[0]);
  if (!Number.isFinite(det) || Math.abs(det) < 1e-12) return null;
  const inverse = cross.map(row => row.map(value => value / det));
  if (inverse.some(row => row.some(value => !Number.isFinite(value)))) return null;
  return { inverse, offset: matrix.slice(9) };
}

function u1TextDot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function u1TextCross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function u1TextSubtract(a, b) {
  return a.map((value, i) => value - b[i]);
}

function u1TextTransformPoint(point, transform) {
  return transform.offset.map((offset, i) =>
    offset + u1TextDot(point, transform.axes.map(axis => axis[i]))
  );
}

// Intersect a line with a mesh in local coordinates. The direction is
// expressed per millimeter in parent coordinates, so the returned t values
// are signed parent-space distances, not normalized mesh-space distances.
function readU1TextSurfaceHits(meshObject, origin, direction, budget) {
  const meshes = getU1TextChildren(meshObject, 'mesh');
  const vertices = getU1TextChildren(meshes[0], 'vertices');
  const triangles = getU1TextChildren(meshes[0], 'triangles');
  if (meshes.length !== 1 || vertices.length !== 1 || triangles.length !== 1) return null;

  const count = vertices[0].children.length;
  budget.vertices -= count;
  if (!count || budget.vertices < 0) return null;
  const points = new Float64Array(count * 3);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let index = 0;
  for (const vertex of vertices[0].children) {
    if (vertex.localName !== 'vertex') return null;
    const values = ['x', 'y', 'z'].map(axis => {
      const raw = vertex.getAttribute(axis);
      return raw === null || raw.trim() === '' ? NaN : Number(raw);
    });
    if (!values.every(Number.isFinite)) return null;
    for (let i = 0; i < 3; i++) {
      points[index++] = values[i];
      min[i] = Math.min(min[i], values[i]);
      max[i] = Math.max(max[i], values[i]);
    }
  }

  // Reject meshes which the line cannot possibly intersect.
  let low = -Infinity;
  let high = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(direction[i]) < 1e-12) {
      if (origin[i] < min[i] - 1e-8 || origin[i] > max[i] + 1e-8) return [];
      continue;
    }
    const a = (min[i] - origin[i]) / direction[i];
    const b = (max[i] - origin[i]) / direction[i];
    low = Math.max(low, Math.min(a, b));
    high = Math.min(high, Math.max(a, b));
  }
  if (low > high) return [];

  budget.remaining -= triangles[0].children.length;
  if (budget.remaining < 0) return null;

  const hits = [];
  for (const triangle of triangles[0].children) {
    if (triangle.localName !== 'triangle') return null;
    const ids = ['v1', 'v2', 'v3'].map(key => {
      const raw = triangle.getAttribute(key);
      return raw === null || raw.trim() === '' ? NaN : Number(raw);
    });
    if (ids.some(id => !Number.isInteger(id) || id < 0 || id >= count)) return null;
    const [a, b, c] = ids.map(id => points.subarray(id * 3, id * 3 + 3));
    const u = u1TextSubtract(b, a);
    const v = u1TextSubtract(c, a);
    const p = u1TextCross(direction, v);
    const det = u1TextDot(u, p);
    if (Math.abs(det) < 1e-12) continue;
    const w = u1TextSubtract(origin, a);
    const s = u1TextDot(w, p) / det;
    if (s < -1e-9 || s > 1 + 1e-9) continue;
    const q = u1TextCross(w, u);
    const t = u1TextDot(direction, q) / det;
    if (t < -1e-9 || s + t > 1 + 1e-9) continue;
    const distance = u1TextDot(v, q) / det;
    if (!Number.isFinite(distance)) return null;
    if (--budget.hits < 0) return null;
    hits.push(distance);
  }
  return hits;
}

async function correctU1EmbeddedTextDepth(
  zip, mainDoc, object, part, bounds, shape, modelCache
) {
  const parent = getU1TextResource(mainDoc, object.getAttribute('id'));
  const containers = getU1TextChildren(parent, 'components');
  if (containers.length !== 1) return false;

  const components = getU1TextChildren(containers[0], 'component');
  const componentFor = id => {
    const matches = components.filter(node => node.getAttribute('objectid') === id);
    return matches.length === 1 ? matches[0] : null;
  };

  const component = componentFor(part.getAttribute('id'));
  const textTransform = component && getU1TextUniformTransform(component);
  if (!textTransform) return false;

  const buildItems = getU1TextChildren(mainDoc.documentElement, 'build')
    .flatMap(node => getU1TextChildren(node, 'item'))
    .filter(node => node.getAttribute('objectid') === object.getAttribute('id'));
  const buildTransforms = buildItems.map(getU1TextUniformTransform);
  if (!buildTransforms.length || buildTransforms.some(value => !value)) return false;
  const buildScale = buildTransforms[0].scale;
  if (buildTransforms.some(tr => Math.abs(tr.scale - buildScale) > 1e-5)) return false;

  const fix = parse3mfTransform(shape.transform);
  if (!fix) return false;

  const flip = fix[0];
  const center = bounds.min.map((value, index) => (value + bounds.max[index]) / 2);
  const origin = u1TextTransformPoint([
    center[0] - flip * fix[9],
    center[1] - fix[10],
    center[2] - flip * fix[11],
  ], textTransform);
  const axis = textTransform.unit[2].map(value => value * flip);

  const hits = [];
  const budget = { vertices: 1500000, remaining: 1000000, hits: 10000 };
  for (const other of getU1TextChildren(object, 'part')) {
    if (
      other.getAttribute('id') === part.getAttribute('id') ||
      other.getAttribute('subtype') !== 'normal_part'
    ) continue;

    const otherComponent = componentFor(other.getAttribute('id'));
    const transform = otherComponent && getU1TextAffineTransform(otherComponent);
    if (!transform) return false;
    const mesh = await resolveU1TextComponentMesh(zip, mainDoc, otherComponent, modelCache);
    if (!mesh) return false;

    const delta = u1TextSubtract(origin, transform.offset);
    const localOrigin = transform.inverse.map(row => u1TextDot(delta, row));
    const localDirection = transform.inverse.map(row => u1TextDot(axis, row));
    const localDistanceScale = Math.hypot(...localDirection);
    if (!Number.isFinite(localDistanceScale) || localDistanceScale < 1e-12) return false;
    const intersections = readU1TextSurfaceHits(mesh, localOrigin, localDirection, budget);
    if (!intersections) return false;
    for (const t of intersections) hits.push({ t, scale: 1 / localDistanceScale });
  }
  if (!hits.length) return false;

  // Orca chooses the closest hit using the distance in the target mesh's
  // coordinate system, and then converts that distance to world millimeters.
  const nearest = shift => {
    let best = null;
    let min = Infinity;
    let ambiguous = false;
    for (const hit of hits) {
      const distance = Math.abs((hit.t + shift) / hit.scale);
      if (distance < min - 1e-8) {
        best = hit;
        min = distance;
        ambiguous = false;
      } else if (Math.abs(distance - min) <= 1e-8 &&
                 Math.abs(hit.t - best.t) > 1e-7) {
        ambiguous = true;
      }
    }
    return ambiguous ? null : best;
  };

  const oldHit = nearest(0);
  if (!oldHit) return false;
  const distance = -oldHit.t * buildScale;
  if (Math.abs(distance) < 0.01) return true;
  // Limit to the range where Orca always considers the distance valid.
  if (Math.abs(distance) > 3.16) return false;

  const scale = textTransform.scale * buildScale;
  const correction = distance / (1 + scale);
  const shift = correction * textTransform.scale;
  const newHit = nearest(shift);
  if (!newHit) return false;
  const newDistance = -(newHit.t + shift) * buildScale;
  if (
    Math.abs(newDistance) < 0.01 ||
    Math.abs(newDistance) > 3.16 ||
    Math.abs(newDistance - correction) > 0.0001
  ) return false;

  fix[11] += correction;
  shape.transform = fix.join(' ');
  return true;
}

// Orca 2.4.0 applies the centering offset of reused meshes after the
// component transform. Newer code applies it before that transform.
// Isolate shared editable texts instead of baking a version-specific offset
// into the transform; original vertices and component matrices stay intact.
function createU1TextMeshIsolation(doc, mainDoc) {
  const used = new Set();
  const counts = new Map();

  const canonicalId = raw => {
    const value = Number(raw);
    return raw !== null && raw !== undefined && String(raw).trim() !== '' &&
      Number.isInteger(value) && value >= 0 && value <= 2147483647
      ? String(value)
      : String(raw);
  };

  const keyFor = part => {
    const entries = getU1TextChildren(part, 'metadata')
      .filter(node => node.getAttribute('key') === 'mesh_shared');
    const raw = entries[0]?.getAttribute('value');
    const value = raw === undefined || raw === null || Number(raw) === -1
      ? canonicalId(part.getAttribute('id')) : canonicalId(raw);
    return { entries, value };
  };

  for (const object of getU1TextChildren(doc.documentElement, 'object')) {
    used.add(canonicalId(object.getAttribute('id')));
    for (const part of getU1TextChildren(object, 'part')) {
      used.add(canonicalId(part.getAttribute('id')));
      const { value } = keyFor(part);
      used.add(value);
      counts.set(value, (counts.get(value) || 0) + 1);
    }
  }
  for (const resource of getU1TextChildren(mainDoc.documentElement, 'resources')) {
    for (const object of getU1TextChildren(resource, 'object')) {
      used.add(canonicalId(object.getAttribute('id')));
      for (const group of getU1TextChildren(object, 'components')) {
        for (const component of getU1TextChildren(group, 'component')) {
          used.add(canonicalId(component.getAttribute('objectid')));
        }
      }
    }
  }

  let next = 2000000000;
  return part => {
    const { entries, value } = keyFor(part);
    if ((counts.get(value) || 0) < 2 || entries.length > 1) return false;
    while (used.has(String(next)) && next > 0) next--;
    if (next <= 0) return false;
    const key = String(next--);
    used.add(key);
    const meta = entries[0] || doc.createElement('metadata');
    meta.setAttribute('key', 'mesh_shared');
    meta.setAttribute('value', key);
    if (!entries.length) part.append(meta);
    return true;
  };
}

function createU1TextAttributes(info, subtype, bounds, ascent) {
  const number = (name, fallback = NaN) => {
    const raw = info.getAttribute(name);
    return raw === null || raw.trim() === '' ? fallback : Number(raw);
  };

  const text = info.getAttribute('text');
  const font = info.getAttribute('font_name')?.trim();
  const size = number('font_size');
  const thickness = number('thickness');
  const embedded = number('embeded_depth', 0);
  const surface = number('surface_type', 0);
  const gap = number('text_gap', 0);
  const lineGap = number('line_gap', 0);
  const horizontal = info.getAttribute('horizontal') || 'center';
  const vertical = info.getAttribute('vertical') || 'middle';
  const positive = subtype === 'normal_part';

  if (
    !text?.trim() || !font || /[;\x00-\x1f\x7f]/.test(font) ||
    ![size, thickness, embedded, surface, gap, lineGap, ascent].every(Number.isFinite) ||
    size <= 0 || thickness <= 0 || embedded < 0 ||
    !['normal_part', 'negative_part'].includes(subtype) ||
    ![0, 1].includes(surface) ||
    !['left', 'center', 'right'].includes(horizontal) ||
    !['top', 'middle', 'bottom'].includes(vertical)
  ) return null;

  // Embedded planar raised text can be represented by the combined depth
  // and a shifted local origin. Other embedded cases need separate validation.
  if (embedded > 0 && (!positive || surface !== 0)) return null;

  const { min, max } = bounds;
  const depth = thickness + embedded;

  // Bambu's planar mesh is offset by 0.015 mm at the reference plane.
  // Some back-facing raised texts store the inverse local X/Z orientation.
  // Verify candidate orientations against the actual extrusion bounds.
  const expectedMin = positive ? -embedded - 0.015 : -thickness + 0.015;
  const expectedMax = positive ? thickness - 0.015 : 0.015;
  const orientationError = flip => {
    const low = flip ? -max[2] : min[2];
    const high = flip ? -min[2] : max[2];
    return Math.max(Math.abs(low - expectedMin), Math.abs(high - expectedMax));
  };

  const normalError = orientationError(false);
  const flippedError = orientationError(true);
  const flip = flippedError + 0.00001 < normalError;

  // Do not assume the orientation of a non-planar or unrelated mesh.
  if (Math.min(normalError, flippedError) > 0.05) return null;

  const xMin = flip ? -max[0] : min[0];
  const xMax = flip ? -min[0] : max[0];
  const xCenter = (xMin + xMax) / 2;

  const x = horizontal === 'left' ? xCenter
    : horizontal === 'right' ? xCenter - xMax
    : 0;

  // Bambu uses 2/5 of the ascent for middle alignment, Orca uses 1/3.
  const y = (min[1] + max[1]) / 2 +
    (vertical === 'middle' ? size * ascent / 15 : 0);

  const z = (min[2] + max[2]) / 2 * (flip ? -1 : 1) + embedded;

  const shape = {
    // 2048 font units per em for the tested Windows fonts.
    scale: size / 2048 * 0.001,
    depth,
    ...(surface === 1 ? { use_surface: '1' } : {}),
    transform: [
      flip ? -1 : 1, 0, 0, 0, 1, 0, 0, 0, flip ? -1 : 1,
      x, y, z,
    ].join(' '),
  };

  const bold = info.getAttribute('bold') === '1' || number('boldness', 0) > 0;
  const italic = info.getAttribute('italic') === '1' || number('skew', 0) !== 0;
  const fontKey = font.toLowerCase();
  const family = fontKey === 'arial' ? 'swiss'
    : fontKey === 'times new roman' ? 'roman'
    : null;
  const fontPitch = family === 'swiss' ? 32 : family === 'roman' ? 16 : 0;

  // Use native font variants instead of synthetic skew/boldness, which
  // Snapmaker Orca cannot represent in its text input without warnings.
  const descriptor =
    `1;9;-12;0;0;0;${bold ? 700 : 400};${italic ? 1 : 0};0;0;1;0;0;${family ? 2 : 0};${fontPitch};${font}`;

  const nativeText = {
    text,
    style_name: 'NORMAL',
    font_descriptor: descriptor,
    font_descriptor_type: 'wxFontDescriptor_Windows',
    line_height: size,
    horizontal,
    vertical,
    ...(family ? { family } : {}),
    face_name: font,
    ...(italic ? { style: 'italic' } : {}),
    ...(bold ? { weight: 'bold' } : {}),
  };

  // Bambu text_gap is in mm, while Orca char_gap uses font units.
  const charGap = Math.round(gap * 2048 / size);
  if (!Number.isSafeInteger(charGap) || !Number.isSafeInteger(lineGap)) return null;
  if (charGap) nativeText.char_gap = charGap;
  // Bambu already stores line_gap in font units. Single-line text has no
  // inter-line spacing; keep its original value in the untouched text_info.
  if (lineGap && /[\r\n]/.test(text)) nativeText.line_gap = lineGap;

  return { shape, nativeText };
}

async function rewriteU1EditableText(zip, project, modelSettingsStr) {
  if (!modelSettingsStr || !/<text_info\b/.test(modelSettingsStr)) {
    return modelSettingsStr;
  }

  const report = {
    convertedCount: 0,
    skippedCount: 0,
    fallbackFonts: [],
    embeddedCorrections: 0,
    embeddedUnresolved: [],
    isolatedMeshes: 0,
    skipped: [],
  };

  const finish = result => {
    project.analysis = { ...(project.analysis || {}), textConversion: report };

    const warnings = [];
    if (report.failed) {
      warnings.push('Editable text conversion was not applied; the existing metadata was retained.');
    }
    if (report.skippedCount) {
      warnings.push(
        `Editable text conversion skipped ${report.skippedCount} text part(s); their original geometry and metadata were retained.`
      );
    }
    if (report.embeddedUnresolved.length) {
      warnings.push(
        `Additional embedded text depth correction could not be verified for ${report.embeddedUnresolved.length} part(s); existing text editability and geometry were retained.`
      );
    }
    if (report.fallbackFonts.length) {
      warnings.push(
        'Editable text positioning used approximate font metrics for: ' +
        report.fallbackFonts.join(', ') +
        '. The original font names were retained.'
      );
    }
    if (warnings.length) {
      project.compatibility = {
        ...(project.compatibility || {}),
        warnings: [...(project.compatibility?.warnings || []), ...warnings],
      };
    }

    return result;
  };

  try {
    if (/<\/?u1_generated_text_(?:shape|config)(?=[\s/>])/.test(modelSettingsStr)) {
      report.failed = true;
      return finish(modelSettingsStr);
    }

    const doc = parseXml(modelSettingsStr);
    const mainDoc = project.model?.modelDoc || parseXml(project.model?.modelStr || '');

    if (
      doc.documentElement?.localName !== 'config' ||
      mainDoc.documentElement?.localName !== 'model' ||
      (mainDoc.documentElement.getAttribute('unit') &&
       mainDoc.documentElement.getAttribute('unit') !== 'millimeter')
    ) return finish(modelSettingsStr);

    const fontCache = new Map();
    const modelCache = new Map();
    const isolateMesh = createU1TextMeshIsolation(doc, mainDoc);
    const readAscent = async name => {
      const key = name.toLowerCase();
      if (!fontCache.has(key)) fontCache.set(key, measureU1TextAscent(name));
      return fontCache.get(key);
    };

    for (const object of getU1TextChildren(doc.documentElement, 'object')) {
      const objectId = object.getAttribute('id');

      for (const part of getU1TextChildren(object, 'part')) {
        const infos = getU1TextChildren(part, 'text_info');
        if (!infos.length) continue;

        // Never overwrite native Orca text/shape metadata.
        if (Array.from(part.children).some(child =>
          child.tagName === 'slic3rpe:text' || child.tagName === 'slic3rpe:shape'
        )) continue;

        const partId = part.getAttribute('id');
        const skip = reason => {
          report.skippedCount++;
          report.skipped.push({ objectId, partId, reason });
        };

        try {
          if (infos.length !== 1 || !objectId || !partId) {
            skip('ambiguous-text-metadata');
            continue;
          }

          const font = infos[0].getAttribute('font_name')?.trim();
          if (!font) {
            skip('missing-font-name');
            continue;
          }

          const bounds = await resolveU1TextMesh(
            zip, mainDoc, objectId, partId, modelCache
          );
          if (!bounds) {
            skip('unresolved-text-mesh');
            continue;
          }

          let ascent = await readAscent(font);
          if (ascent === null) {
            // Use known font metrics if browser-local font access is blocked;
            // otherwise Arial is only an approximation for an unknown font.
            const known = {
              arial: 1854 / 2048,
              'times new roman': 1825 / 2048,
              'segoe ui': 2210 / 2048,
            };
            ascent = Object.hasOwn(known, font.toLowerCase())
              ? known[font.toLowerCase()]
              : (await readAscent('Arial')) ?? known.arial;

            if (!report.fallbackFonts.includes(font)) report.fallbackFonts.push(font);
          }

          const attributes = createU1TextAttributes(
            infos[0], part.getAttribute('subtype'), bounds, ascent
          );
          if (!attributes) {
            skip('unsupported-text-geometry-or-settings');
            continue;
          }

          // Embedded planar text may get an additional native distance from
          // the underlying surface when Orca regenerates its geometry.
          if (Number(infos[0].getAttribute('embeded_depth')) > 0) {
            let corrected = false;
            try {
              corrected = await correctU1EmbeddedTextDepth(
                zip, mainDoc, object, part, bounds, attributes.shape, modelCache
              );
            } catch {
              // Keep the original text metadata when the surface is ambiguous.
            }
            if (corrected) report.embeddedCorrections++;
            else report.embeddedUnresolved.push({ objectId, partId });
          }

          if (isolateMesh(part)) report.isolatedMeshes++;

          // The native Orca format uses literal slic3rpe: names without a
          // namespace declaration. Build ordinary XML elements first so the
          // browser serializer can safely escape all attribute values.
          const shape = doc.createElement('u1_generated_text_shape');
          const nativeText = doc.createElement('u1_generated_text_config');

          for (const [key, value] of Object.entries(attributes.shape)) {
            shape.setAttribute(key, String(value));
          }
          for (const [key, value] of Object.entries(attributes.nativeText)) {
            nativeText.setAttribute(key, String(value));
          }

          part.append(shape, nativeText);
          report.convertedCount++;
        } catch {
          skip('text-conversion-failed');
        }
      }
    }

    const result = report.convertedCount
      ? serializeXml(doc)
          .replace(/<(\/?)(u1_generated_text_shape)(?=[\s/>])/g, '<$1slic3rpe:shape')
          .replace(/<(\/?)(u1_generated_text_config)(?=[\s/>])/g, '<$1slic3rpe:text')
      : modelSettingsStr;

    return finish(result);
  } catch {
    // Optional editability must never prevent an otherwise valid conversion.
    report.convertedCount = 0;
    report.failed = true;
    return finish(modelSettingsStr);
  }
}


async function rewriteU13mfMetadata(zip, project) {
  const idMapping = buildFilamentIdMapping(
    project.filaments.source
  );

  const modifiedSliceInfo = await rewriteSliceInfoConfig(
    project.original.sliceEntry,
    idMapping,
    project.filaments.mapped.colors,
    project.filaments.mapped.types
  );

  const targetFilamentCount = Math.max(
    TARGET_FILAMENTS,
    project.filaments?.mapped?.colors?.length || 0,
    project.filaments?.source?.length || 0
  );

  const modifiedModelSettings =
    await rewriteModelSettingsConfig(
      project.original.modelSettingsEntry ||
        zip.file('Metadata/model_settings.config'),

      idMapping,
      targetFilamentCount
    );

  const multiPlateRewrite =
    rewriteMultiPlateModel(project);

  const editableModelSettings =
    await rewriteU1EditableText(
      zip,
      project,
      modifiedModelSettings
    );

  return {
    idMapping,
    modifiedSliceInfo,
    modifiedModelSettings: editableModelSettings,

    modified3DModel: multiPlateRewrite.modified3DModel,
    multiPlatePositioning: multiPlateRewrite.multiPlatePositioning,
  };
}