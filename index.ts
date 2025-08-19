/// <reference types="@figma/plugin-typings" />

// Show the UI
figma.showUI(__html__, { width: 240, height: 120 });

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

// Handle messages from UI
figma.ui.onmessage = (msg) => {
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
};

console.log('Figma selection logger plugin loaded');
