const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');

let privateKeyPEM = null;
let publicKeyPEM = null;

/**
 * Initializes and loads the persistent ECDSA key pair.
 * If keys do not exist in the specified folder, they are generated.
 * @param {string} keysDir Folder to store/load keys.
 */
async function initializeKeys(keysDir) {
  const privateKeyPath = path.join(keysDir, 'defcon_private.pem');
  const publicKeyPath = path.join(keysDir, 'defcon_public.pem');

  try {
    await fs.mkdir(keysDir, { recursive: true });
  } catch (e) {
    // Ignore if directory already exists
  }

  try {
    privateKeyPEM = await fs.readFile(privateKeyPath, 'utf8');
    publicKeyPEM = await fs.readFile(publicKeyPath, 'utf8');
  } catch (err) {
    // Generate new ECDSA key pair using prime256v1 curve
    const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', {
      namedCurve: 'prime256v1',
      privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem',
      },
      publicKeyEncoding: {
        type: 'spki',
        format: 'pem',
      },
    });

    privateKeyPEM = privateKey;
    publicKeyPEM = publicKey;

    await fs.writeFile(privateKeyPath, privateKeyPEM, 'utf8');
    await fs.writeFile(publicKeyPath, publicKeyPEM, 'utf8');
  }

  return { privateKey: privateKeyPEM, publicKey: publicKeyPEM };
}

/**
 * Signs any data payload using the loaded private key.
 * @param {string|object} data Data to sign.
 * @returns {string} Base64 signature.
 */
function signPayload(data) {
  if (!privateKeyPEM) {
    throw new Error('Cryptographic keys have not been initialized.');
  }

  const sign = crypto.createSign('SHA256');
  const stringified = typeof data === 'string' ? data : JSON.stringify(data);
  sign.update(stringified);
  sign.end();

  return sign.sign(privateKeyPEM, 'base64');
}

/**
 * Verifies a digital signature against a payload using a public key.
 * @param {string|object} data Original data payload.
 * @param {string} signature Base64 signature.
 * @param {string} pubKey PEM-encoded public key.
 * @returns {boolean} True if valid, false otherwise.
 */
function verifyPayload(data, signature, pubKey) {
  try {
    const verify = crypto.createVerify('SHA256');
    const stringified = typeof data === 'string' ? data : JSON.stringify(data);
    verify.update(stringified);
    verify.end();

    const keyToUse = pubKey || publicKeyPEM;
    if (!keyToUse) {
      throw new Error('Public key is required for verification.');
    }

    return verify.verify(keyToUse, signature, 'base64');
  } catch (err) {
    console.error('Signature verification failed:', err);
    return false;
  }
}

module.exports = {
  initializeKeys,
  signPayload,
  verifyPayload,
};
