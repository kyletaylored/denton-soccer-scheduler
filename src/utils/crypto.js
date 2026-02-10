/**
 * Client-side password hashing utility using Web Crypto API.
 *
 * Hashes passwords using SHA-256 before transmission to Apps Script backend.
 * Hash format matches Apps Script Utilities.computeDigest output for verification.
 */

/**
 * Hash a password using SHA-256.
 *
 * @param {string} password - The password to hash
 * @returns {Promise<string>} SHA-256 hash as hex string (64 characters)
 * @throws {Error} If crypto.subtle is not available or password is invalid
 *
 * @example
 * const hash = await hashPassword('myPassword123');
 * console.log(hash); // "ef92b7..." (64 character hex string)
 */
export async function hashPassword(password) {
  // Validate input
  if (!password || typeof password !== 'string') {
    throw new Error('Password must be a non-empty string');
  }

  if (password.trim().length === 0) {
    throw new Error('Password cannot be empty or whitespace only');
  }

  // Check for Web Crypto API availability
  if (!crypto || !crypto.subtle) {
    throw new Error(
      'Web Crypto API is not available. Password hashing requires HTTPS or localhost context.'
    );
  }

  try {
    // Encode password as UTF-8 bytes
    const msgUint8 = new TextEncoder().encode(password);

    // Hash using SHA-256
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);

    // Convert hash buffer to hex string
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray
      .map(b => ('00' + b.toString(16)).slice(-2))
      .join('');

    return hashHex;
  } catch (error) {
    throw new Error(`Password hashing failed: ${error.message}`);
  }
}
