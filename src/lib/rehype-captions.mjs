// Image captions for blog posts.
// Turns   ![description](./picture.png "My caption")   into a picture with "My caption" underneath it.
// (The part in quotes is Markdown's "title". Without one, the image is left as it is.)
import { visit } from 'unist-util-visit';

export default function rehypeCaptions() {
  return (tree) => {
    // Look at every paragraph on the page...
    visit(tree, 'element', (node) => {
      if (node.tagName !== 'p') return;

      // ...and find the ones that hold nothing but a single image.
      const children = node.children.filter((child) => !(child.type === 'text' && child.value.trim() === ''));
      const image = children[0];
      if (children.length !== 1 || image.type !== 'element' || image.tagName !== 'img') return;

      const caption = image.properties.title;
      if (!caption) return;
      delete image.properties.title;   // the caption is shown underneath, so it's not needed as a tooltip too

      // Turn the paragraph into <figure><img><figcaption>caption</figcaption></figure>
      node.tagName = 'figure';
      node.children = [
        image,
        { type: 'element', tagName: 'figcaption', properties: {}, children: [{ type: 'text', value: caption }] },
      ];
    });
  };
}
