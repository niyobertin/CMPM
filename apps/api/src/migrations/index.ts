import { Init1796685999916 } from "./1796685999916-Init";
import { Donations1796686829940 } from "./1796686829940-Donations";
import { Sponsorship1796687999059 } from "./1796687999059-Sponsorship";
import { SponsorshipRecords1796689737435 } from "./1796689737435-SponsorshipRecords";
import { Settlements1796690734533 } from "./1796690734533-Settlements";
import { Sms1796709583236 } from "./1796709583236-Sms";
import { RemoveBulkSms1796711000000 } from "./1796711000000-RemoveBulkSms";

/** Every migration, in order. Listed explicitly so the bundled server can run them too. */
export const migrations = [Init1796685999916, Donations1796686829940, Sponsorship1796687999059, SponsorshipRecords1796689737435, Settlements1796690734533, Sms1796709583236, RemoveBulkSms1796711000000];
