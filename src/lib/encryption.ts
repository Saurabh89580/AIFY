import Cryptr from "cryptr";

let cryptr: Cryptr | undefined;

/** Created on first use, so that a build doesn't need the key. */
const getCryptr = () => {
  if (!cryptr) {
    const key = process.env.ENCRYPTION_KEY;
    if (!key) throw new Error("ENCRYPTION_KEY is not set");
    cryptr = new Cryptr(key);
  }
  return cryptr;
};

export const encrypt = (text: string) => getCryptr().encrypt(text);
export const decrypt = (text: string) => getCryptr().decrypt(text);
