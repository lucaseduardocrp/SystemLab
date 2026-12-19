import { blueTeam } from './security-blue-team';
import { devsecops } from './security-devsecops';
import { cryptoAuth } from './security-crypto-auth';
import { foundations } from './security-foundations';
import { networkSecurity } from './security-network';
import { offensive } from './security-offensive';
import { pentest } from './security-pentest';
import { secureEngineering } from './security-engineering';
import { webSecurity } from './security-web';
import { cicdTesting } from './security-cicd';
import { iacCloud } from './security-iac';
import { containerSecurity } from './security-containers';
import { devsecopsArchitecture } from './security-architecture';
import { certSecurityPlus } from './cert-security-plus';
import { certPentest } from './cert-pentest';
import { certCloud } from './cert-cloud';
import { certCissp } from './cert-cissp';
import { certDevsecops } from './cert-devsecops';
import type { TrackModule } from './types';

/** The cybersecurity area, junior first. */
export const securityModules: TrackModule[] = [
  foundations, cryptoAuth, certSecurityPlus,
  webSecurity, pentest, networkSecurity, devsecops, cicdTesting, iacCloud, certPentest, certCloud,
  blueTeam, offensive, secureEngineering, containerSecurity, devsecopsArchitecture, certCissp, certDevsecops,
];
