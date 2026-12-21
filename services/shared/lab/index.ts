import { activeDirectory } from './labs/active-directory';
import { cloudEmulated } from './labs/cloud-emulated';
import { defensiveIncident } from './labs/defensive-incident';
import { devsecopsSecrets } from './labs/devsecops-secrets';
import { dockerImages } from './labs/docker-images';
import { kubernetesBasics } from './labs/kubernetes-basics';
import { firstNetwork } from './labs/first-network';
import { linuxServices } from './labs/linux-services';
import { linuxUsers } from './labs/linux-users';
import { networkRouting } from './labs/network-routing';
import { networkSegmentation } from './labs/network-segmentation';
import { offensiveRecon } from './labs/offensive-recon';
import { redVsBlue } from './labs/red-vs-blue';
import type { LabDefinition } from './types';

export * from './engine';
export * from './paths';
export * from './runtime';
export * from './types';

export const labs: LabDefinition[] = [
  firstNetwork, linuxUsers, linuxServices, networkRouting, networkSegmentation,
  devsecopsSecrets, offensiveRecon, defensiveIncident, redVsBlue, cloudEmulated,
  // Need the on-demand QEMU driver.
  dockerImages, kubernetesBasics, activeDirectory,
];

export const getLab = (slug: string): LabDefinition | undefined => labs.find((lab) => lab.slug === slug);
