/// <reference types="@figma/plugin-typings" />

// Show the UI
figma.showUI(__html__, { width: 240, height: 180 });

// Function to extract node details
function extractNodeDetails(node: SceneNode): any {
  const baseDetails = {
    id: node.id,
    name: node.name,
    type: node.type,
    visible: node.visible,
    locked: node.locked
  };

  // Add position and size for nodes that have them
  if ('x' in node && 'y' in node) {
    (baseDetails as any).x = node.x;
    (baseDetails as any).y = node.y;
  }
  
  if ('width' in node && 'height' in node) {
    (baseDetails as any).width = node.width;
    (baseDetails as any).height = node.height;
  }

  // Add rotation if available
  if ('rotation' in node) {
    (baseDetails as any).rotation = node.rotation;
  }

  // Add fill information for nodes with fills
  if ('fills' in node && node.fills && Array.isArray(node.fills) && node.fills.length > 0) {
    (baseDetails as any).fills = node.fills;
  }

  // Add stroke information for nodes with strokes
  if ('strokes' in node && node.strokes && Array.isArray(node.strokes) && node.strokes.length > 0) {
    (baseDetails as any).strokes = node.strokes;
  }

  // Add text content for text nodes
  if (node.type === 'TEXT') {
    (baseDetails as any).characters = (node as TextNode).characters;
    (baseDetails as any).fontSize = (node as TextNode).fontSize;
    (baseDetails as any).fontName = (node as TextNode).fontName;
  }

  return baseDetails;
}

// Listen for selection changes
figma.on('selectionchange', () => {
  const selection = figma.currentPage.selection;
  
  // Update UI with selection count
  figma.ui.postMessage({
    type: 'selection-update',
    data: { count: selection.length }
  });
  
  // Log to console as before
  if (selection.length > 0) {
    console.log('Selected items:', selection);
    
    selection.forEach((node: SceneNode, index: number) => {
      console.log(`Item ${index + 1}:`, extractNodeDetails(node));
    });
  } else {
    console.log('No items selected');
  }
});

// Function to find a node by ID in the current page
function findNodeById(id: string): SceneNode | null {
  function searchNode(node: BaseNode): SceneNode | null {
    if (node.id === id && 'type' in node) {
      return node as SceneNode;
    }
    if ('children' in node) {
      for (const child of (node as ChildrenMixin).children) {
        const found = searchNode(child);
        if (found) return found;
      }
    }
    return null;
  }
  
  return searchNode(figma.currentPage);
}

// Function to update node properties safely
function updateNodeProperties(node: SceneNode, nodeData: any): void {
  try {
    // Update basic properties
    if (nodeData.name && nodeData.name !== node.name) {
      node.name = nodeData.name;
    }
    if (typeof nodeData.visible === 'boolean' && nodeData.visible !== node.visible) {
      node.visible = nodeData.visible;
    }
    if (typeof nodeData.locked === 'boolean' && nodeData.locked !== node.locked) {
      node.locked = nodeData.locked;
    }

    // Update position for nodes that support it
    if ('x' in node && typeof nodeData.x === 'number') {
      try {
        (node as any).x = nodeData.x;
      } catch (e) {
        console.log(`Cannot set x position for ${node.type}`);
      }
    }
    if ('y' in node && typeof nodeData.y === 'number') {
      try {
        (node as any).y = nodeData.y;
      } catch (e) {
        console.log(`Cannot set y position for ${node.type}`);
      }
    }

    // Update size for nodes that support it
    if ('resize' in node && typeof nodeData.width === 'number' && typeof nodeData.height === 'number') {
      try {
        (node as any).resize(nodeData.width, nodeData.height);
      } catch (e) {
        // Try setting width and height directly if resize fails
        try {
          if ('width' in node) (node as any).width = nodeData.width;
          if ('height' in node) (node as any).height = nodeData.height;
        } catch (e2) {
          console.log(`Cannot resize ${node.type}`);
        }
      }
    }

    // Update rotation for nodes that support it
    if ('rotation' in node && typeof nodeData.rotation === 'number') {
      try {
        (node as any).rotation = nodeData.rotation;
      } catch (e) {
        console.log(`Cannot set rotation for ${node.type}`);
      }
    }

    // Update fills for nodes that support them
    if ('fills' in node && nodeData.fills && Array.isArray(nodeData.fills)) {
      try {
        (node as any).fills = nodeData.fills;
      } catch (e) {
        console.log(`Cannot set fills for ${node.type}`);
      }
    }

    // Update strokes for nodes that support them
    if ('strokes' in node && nodeData.strokes && Array.isArray(nodeData.strokes)) {
      try {
        (node as any).strokes = nodeData.strokes;
      } catch (e) {
        console.log(`Cannot set strokes for ${node.type}`);
      }
    }

    // Update text properties for TEXT nodes
    if (node.type === 'TEXT' && nodeData.type === 'TEXT') {
      const textNode = node as TextNode;
      try {
        if (nodeData.characters && nodeData.characters !== textNode.characters) {
          textNode.characters = nodeData.characters;
        }
        if (nodeData.fontSize && nodeData.fontSize !== textNode.fontSize) {
          textNode.fontSize = nodeData.fontSize;
        }
        if (nodeData.fontName && JSON.stringify(nodeData.fontName) !== JSON.stringify(textNode.fontName)) {
          textNode.fontName = nodeData.fontName;
        }
      } catch (e) {
        console.log(`Cannot update text properties: ${e}`);
      }
    }
  } catch (error) {
    console.error(`Error updating node properties for ${node.type}:`, error);
    throw error;
  }
}

// Function to create a new node based on type and data
function createNodeFromData(nodeData: any): SceneNode | null {
  let newNode: SceneNode | null = null;

  try {
    switch (nodeData.type) {
      case 'RECTANGLE':
        newNode = figma.createRectangle();
        break;
      case 'ELLIPSE':
        newNode = figma.createEllipse();
        break;
      case 'TEXT':
        newNode = figma.createText();
        break;
      case 'FRAME':
        newNode = figma.createFrame();
        break;
      case 'GROUP':
        newNode = figma.group([], figma.currentPage);
        break;
      case 'LINE':
        newNode = figma.createLine();
        break;
      default:
        console.log(`Cannot create node of type: ${nodeData.type}`);
        return null;
    }

    if (newNode) {
      // Set the ID to match the imported data
      // Note: We can't actually set the ID in Figma, so we'll update properties instead
      updateNodeProperties(newNode, nodeData);
      
      // Add to current page
      figma.currentPage.appendChild(newNode);
    }

    return newNode;
  } catch (error) {
    console.error('Error creating node:', error);
    return null;
  }
}

// Handle messages from UI
figma.ui.onmessage = async (msg) => {
  if (msg.type === 'export-json') {
    const selection = figma.currentPage.selection;
    
    if (selection.length === 0) {
      figma.notify('No items selected to export');
      return;
    }

    // Extract details from all selected nodes
    const exportData = {
      exportedAt: new Date().toISOString(),
      selectionCount: selection.length,
      nodes: selection.map(node => extractNodeDetails(node))
    };

    // Create JSON string
    const jsonString = JSON.stringify(exportData, null, 2);
    
    // Send JSON data to UI for file download
    figma.ui.postMessage({
      type: 'download-json',
      data: jsonString
    });
    
    figma.notify(`Exported ${selection.length} node${selection.length > 1 ? 's' : ''} to JSON file`);
    
    // Also log to console
    console.log('Exported JSON:', jsonString);
    
    figma.ui.postMessage({ type: 'export-complete' });
  } 
  else if (msg.type === 'import-json') {
    try {
      const importData = msg.data;
      
      if (!importData.nodes || !Array.isArray(importData.nodes)) {
        figma.ui.postMessage({
          type: 'import-error',
          data: 'Invalid JSON format - missing nodes array'
        });
        return;
      }

      let updatedCount = 0;
      let createdCount = 0;

      // Load fonts for text nodes
      const textNodes = importData.nodes.filter((node: any) => node.type === 'TEXT');
      if (textNodes.length > 0) {
        // Load default font
        await figma.loadFontAsync({ family: "Roboto", style: "Regular" });
      }

      for (const nodeData of importData.nodes) {
        // Try to find existing node by ID
        const existingNode = findNodeById(nodeData.id);
        
        if (existingNode) {
          // Update existing node
          updateNodeProperties(existingNode, nodeData);
          updatedCount++;
        } else {
          // Create new node
          const newNode = createNodeFromData(nodeData);
          if (newNode) {
            createdCount++;
          }
        }
      }

      figma.notify(`Import complete: ${updatedCount} updated, ${createdCount} created`);
      
      figma.ui.postMessage({
        type: 'import-complete',
        data: { updated: updatedCount, created: createdCount }
      });

      console.log(`Import complete: ${updatedCount} nodes updated, ${createdCount} nodes created`);

    } catch (error) {
      console.error('Import error:', error);
      figma.ui.postMessage({
        type: 'import-error',
        data: error instanceof Error ? error.message : 'Unknown error'
      });
      figma.notify('Import failed - check console for details');
    }
  }
};

console.log('Figma selection logger plugin loaded');
