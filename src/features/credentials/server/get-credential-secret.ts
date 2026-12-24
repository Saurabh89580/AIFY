import { NonRetriableError } from "inngest";
import type { CredentialType } from "@/generated/prisma";
import prisma from "@/lib/db";
import { decrypt } from "@/lib/encryption";
import { CREDENTIAL_CATALOG } from "../credential-catalog";

interface CredentialQuery {
  id: string;
  userId: string;
  type: CredentialType;
}

/** The decrypted secret, only when the credential belongs to the user. */
export const getCredentialSecret = async ({
  id,
  userId,
  type,
}: CredentialQuery) => {
  const credential = await prisma.credential.findFirst({
    where: { id, userId, type },
  });
  if (!credential) {
    throw new NonRetriableError(
      `The ${CREDENTIAL_CATALOG[type].label} credential for this node no longer exists`,
    );
  }
  return decrypt(credential.value);
};
