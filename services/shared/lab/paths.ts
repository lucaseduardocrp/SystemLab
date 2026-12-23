import { localized as t } from '../i18n/locale';
import type { LabPath } from './types';

export const labPaths: LabPath[] = [
  {
    id: 'systems-engineer',
    title: t('Engenheiro de Sistemas', 'Systems Engineer'),
    summary: t('Do servidor Linux à rede entre máquinas.', 'From the Linux server to the network between machines.'),
    labs: ['linux-users-permissions', 'linux-services-logs', 'build-your-first-network', 'network-vlsm', 'network-routing', 'network-dns-dhcp', 'samba-active-directory'],
  },
  {
    id: 'devsecops-engineer',
    title: t('Engenheiro DevSecOps', 'DevSecOps Engineer'),
    summary: t('Redes, segmentação e segredos fora do código.', 'Networks, segmentation and secrets out of the code.'),
    labs: ['build-your-first-network', 'linux-services-logs', 'network-segmentation', 'network-dmz', 'web-app-exploit', 'tls-mitm', 'devsecops-secrets', 'emulated-cloud-security', 'docker-build-and-harden', 'kubernetes-first-cluster', 'kubernetes-network-policy-ingress', 'kubernetes-multi-node', 'kubernetes-multi-cluster'],
  },
  {
    id: 'network-engineer',
    title: t('Engenheiro de Redes', 'Network Engineer'),
    summary: t('Sub-redes, roteamento, NAT, DHCP e DNS, DMZ e VPN entre filiais.', 'Subnets, routing, NAT, DHCP and DNS, a DMZ and a VPN between branches.'),
    labs: ['build-your-first-network', 'network-vlsm', 'network-routing', 'network-nat', 'network-segmentation', 'network-dns-dhcp', 'network-dmz', 'network-site-to-site-vpn'],
  },
  {
    id: 'penetration-tester',
    title: t('Pentester', 'Penetration Tester'),
    summary: t('Reconhecimento, exploração autorizada e correção.', 'Reconnaissance, authorised exploitation and remediation.'),
    labs: ['build-your-first-network', 'linux-users-permissions', 'password-cracking', 'offensive-recon', 'web-app-exploit', 'linux-privesc', 'red-vs-blue'],
  },
  {
    id: 'soc-analyst',
    title: t('Analista de Cibersegurança', 'Cybersecurity Analyst'),
    summary: t('Ler logs, conter o ataque e registrar o incidente.', 'Read logs, contain the attack and record the incident.'),
    labs: ['linux-services-logs', 'network-segmentation', 'pcap-forensics', 'detection-engineering', 'incident-timeline', 'defensive-incident', 'tls-mitm', 'red-vs-blue'],
  },
];
