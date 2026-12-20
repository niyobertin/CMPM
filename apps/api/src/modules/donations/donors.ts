import type { DonorType } from "@cmp/shared/enums";
import type { EntityManager } from "typeorm";
import { Donor } from "../../entities";

export type DonorInput = { type: DonorType; name: string; organization: string | null; email: string | null; phone: string | null; locale: string; country?: string | null };

/** Reuses the donor with the same email so their giving history stays together. */
export async function findOrCreateDonor(manager: EntityManager, input: DonorInput): Promise<Donor> {
  const repository = manager.getRepository(Donor);
  const existing = input.email ? await repository.findOneBy({ email: input.email }) : null;
  if (!existing) return repository.save(repository.create({ country: null, ...input }));
  Object.assign(existing, { name: input.name, type: input.type, organization: input.organization, phone: input.phone ?? existing.phone, country: input.country ?? existing.country });
  return repository.save(existing);
}
