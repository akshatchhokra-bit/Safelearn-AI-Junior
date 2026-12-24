// PICTURES: turning photo files into images the AI can look at.
// Nothing is uploaded: pictures stay inside the browser.

// Turns a file the kid picked into an <img> element, ready for the AI
export function fileToImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That file is not a picture.'));
    img.src = URL.createObjectURL(file);
  });
}

// Loads a picture from a web address on this server (used for sample pictures)
export function urlToImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load ' + url));
    img.src = url;
  });
}
