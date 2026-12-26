// PICTURES: turning photo files into small images the AI can look at.
// Nothing is uploaded: pictures stay inside the browser.

// MobileNet looks at pictures 224 pixels wide and tall. A phone photo can be 4000 pixels wide,
// which is 300 times more pixels to handle. So every picture is shrunk to 224 x 224 first.
const SIZE = 224;

// Loads a picture from an address (a file on this computer or a sample photo on the server)
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That file is not a picture.'));
    img.src = src;
  });
}

// Cuts the middle square out of the picture and shrinks it to 224 x 224
async function shrink(big) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const side = Math.min(big.naturalWidth, big.naturalHeight);        // the biggest square that fits
  const left = (big.naturalWidth - side) / 2, up = (big.naturalHeight - side) / 2;
  canvas.getContext('2d').drawImage(big, left, up, side, side, 0, 0, SIZE, SIZE);
  return loadImage(canvas.toDataURL('image/jpeg', 0.9));             // a small, normal <img>
}

// Turns a file the kid picked into a small <img>, ready for the AI
export async function fileToImage(file) {
  const url = URL.createObjectURL(file);
  try {
    return await shrink(await loadImage(url));
  } finally {
    URL.revokeObjectURL(url);   // let the browser forget the big original
  }
}

// Loads a sample picture from this server (public/samples) and shrinks it
export async function urlToImage(url) {
  return shrink(await loadImage(url));
}
