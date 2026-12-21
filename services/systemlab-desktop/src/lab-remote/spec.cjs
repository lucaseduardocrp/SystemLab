// The only lab description the agent accepts: known fields, bounded sizes. Everything else is dropped, so a
// client cannot ask for devices, host folders or a network that leaves the virtual switch.
const LIMITS = { nodes: 4, networks: 8, interfaces: 4, nodeRamMb: 4096, totalRamMb: 6144, commands: 50, commandLength: 16_384 };

const NAME = /^[a-z0-9][a-z0-9-]{0,30}$/i;
const ID = /^[\w-]{1,31}$/;
const ADDRESS = /^[0-9a-f.:]{2,45}\/\d{1,3}$/i;

function check(condition, what) {
  if (!condition) throw new Error(`Invalid lab: ${what}.`);
}
const list = (value, max, what) => { check(Array.isArray(value) && value.length <= max, what); return value; };

function sanitizeSpec(spec) {
  const networks = list(spec?.networks, LIMITS.networks, 'networks').map((network) => {
    check(typeof network?.id === 'string' && ID.test(network.id) && typeof network.cidr === 'string' && network.cidr.length <= 64, 'network');
    return { id: network.id, cidr: network.cidr };
  });
  const known = new Set(networks.map((network) => network.id));
  const nodes = list(spec.nodes, LIMITS.nodes, 'machines').map((node) => {
    check(typeof node?.name === 'string' && NAME.test(node.name), 'machine name');
    check(Number.isInteger(node.ramMb) && node.ramMb >= 128 && node.ramMb <= LIMITS.nodeRamMb, 'machine memory');
    return {
      name: node.name,
      ramMb: node.ramMb,
      interfaces: list(node.interfaces, LIMITS.interfaces, 'interfaces').map((item) => {
        check(known.has(item?.network), 'unknown network');
        if (item.address === undefined) return { network: item.network };
        check(typeof item.address === 'string' && ADDRESS.test(item.address), 'address');
        return { network: item.network, address: item.address };
      }),
      setup: list(node.setup, LIMITS.commands, 'setup').map((command) => {
        check(typeof command === 'string' && command.length <= LIMITS.commandLength, 'setup command');
        return command;
      }),
    };
  });
  check(nodes.length > 0 && new Set(nodes.map((node) => node.name)).size === nodes.length, 'machines');
  check(nodes.reduce((total, node) => total + node.ramMb, 0) <= LIMITS.totalRamMb, 'total memory');
  return { networks, nodes };
}

module.exports = { LIMITS, sanitizeSpec };
