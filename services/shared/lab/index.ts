import { activeDirectory } from './labs/active-directory';
import { cloudEmulated } from './labs/cloud-emulated';
import { defensiveIncident } from './labs/defensive-incident';
import { devsecopsSecrets } from './labs/devsecops-secrets';
import { dockerImages } from './labs/docker-images';
import { kubernetesBasics } from './labs/kubernetes-basics';
import { firstNetwork } from './labs/first-network';
import { linuxServices } from './labs/linux-services';
import { linuxUsers } from './labs/linux-users';
import { networkDnsDhcp } from './labs/network-dns-dhcp';
import { networkDmz } from './labs/network-dmz';
import { networkNat } from './labs/network-nat';
import { networkRouting } from './labs/network-routing';
import { networkSegmentation } from './labs/network-segmentation';
import { kubernetesMultiCluster } from './labs/kubernetes-multi-cluster';
import { kubernetesMultiNode } from './labs/kubernetes-multi-node';
import { kubernetesNetwork } from './labs/kubernetes-network';
import { networkSiteToSiteVpn } from './labs/network-site-to-site-vpn';
import { networkVlsm } from './labs/network-vlsm';
import { offensiveRecon } from './labs/offensive-recon';
import { redVsBlue } from './labs/red-vs-blue';
import { webAppExploit } from './labs/web-app-exploit';
import { linuxPrivesc } from './labs/linux-privesc';
import { pcapForensics } from './labs/pcap-forensics';
import { passwordCracking } from './labs/password-cracking';
import { tlsMitm } from './labs/tls-mitm';
import { incidentTimeline } from './labs/incident-timeline';
import { detectionEngineering } from './labs/detection-engineering';
import type { LabDefinition } from './types';

export * from './engine';
export * from './paths';
export * from './runtime';
export * from './types';
export * from './variation';

export const labs: LabDefinition[] = [
  firstNetwork, linuxUsers, linuxServices, networkVlsm, networkRouting, networkNat, networkSegmentation, networkDmz,
  devsecopsSecrets, offensiveRecon, defensiveIncident, redVsBlue, cloudEmulated,
  webAppExploit, linuxPrivesc, passwordCracking, pcapForensics, incidentTimeline, detectionEngineering, tlsMitm,
  // Need the on-demand QEMU driver.
  dockerImages, kubernetesBasics, activeDirectory, networkDnsDhcp, networkSiteToSiteVpn, kubernetesNetwork, kubernetesMultiNode, kubernetesMultiCluster,
];

export const getLab = (slug: string): LabDefinition | undefined => labs.find((lab) => lab.slug === slug);
