// IP 协议号查询: 按协议号或名称双向查 IANA 协议表与 RFC
export interface IpProtocolEntry {
  number: number;
  keyword: string;
  name: string;
  rfc: string;
}

/** 常见 IANA 协议号 (IPv4/IPv6 协议字段) */
export const IP_PROTOCOLS: IpProtocolEntry[] = [
  { number: 0, keyword: 'HOPOPT', name: 'IPv6 Hop-by-Hop Option', rfc: 'RFC 8200' },
  { number: 1, keyword: 'ICMP', name: 'Internet Control Message', rfc: 'RFC 792' },
  { number: 2, keyword: 'IGMP', name: 'Internet Group Management', rfc: 'RFC 1112' },
  { number: 4, keyword: 'IPv4', name: 'IPv4 encapsulation', rfc: 'RFC 2003' },
  { number: 6, keyword: 'TCP', name: 'Transmission Control Protocol', rfc: 'RFC 9293' },
  { number: 8, keyword: 'EGP', name: 'Exterior Gateway Protocol', rfc: 'RFC 888' },
  { number: 9, keyword: 'IGP', name: 'Interior Gateway Protocol', rfc: 'RFC 791' },
  { number: 17, keyword: 'UDP', name: 'User Datagram Protocol', rfc: 'RFC 768' },
  { number: 27, keyword: 'RDP', name: 'Reliable Data Protocol', rfc: 'RFC 908' },
  { number: 33, keyword: 'DCCP', name: 'Datagram Congestion Control Protocol', rfc: 'RFC 4340' },
  { number: 41, keyword: 'IPv6', name: 'IPv6 encapsulation', rfc: 'RFC 2473' },
  { number: 43, keyword: 'IPv6-Route', name: 'Routing Header for IPv6', rfc: 'RFC 8200' },
  { number: 44, keyword: 'IPv6-Frag', name: 'Fragment Header for IPv6', rfc: 'RFC 8200' },
  { number: 46, keyword: 'RSVP', name: 'Resource Reservation Protocol', rfc: 'RFC 2205' },
  { number: 47, keyword: 'GRE', name: 'Generic Routing Encapsulation', rfc: 'RFC 2784' },
  { number: 50, keyword: 'ESP', name: 'Encap Security Payload', rfc: 'RFC 4303' },
  { number: 51, keyword: 'AH', name: 'Authentication Header', rfc: 'RFC 4302' },
  { number: 58, keyword: 'IPv6-ICMP', name: 'ICMP for IPv6', rfc: 'RFC 4443' },
  { number: 59, keyword: 'IPv6-NoNxt', name: 'No Next Header for IPv6', rfc: 'RFC 8200' },
  { number: 60, keyword: 'IPv6-Opts', name: 'Destination Options for IPv6', rfc: 'RFC 8200' },
  { number: 88, keyword: 'EIGRP', name: 'Enhanced Interior Gateway Routing Protocol', rfc: 'RFC 7868' },
  { number: 89, keyword: 'OSPFIGP', name: 'Open Shortest Path First', rfc: 'RFC 2328' },
  { number: 103, keyword: 'PIM', name: 'Protocol Independent Multicast', rfc: 'RFC 7761' },
  { number: 108, keyword: 'IPComp', name: 'IP Payload Compression Protocol', rfc: 'RFC 3173' },
  { number: 112, keyword: 'VRRP', name: 'Virtual Router Redundancy Protocol', rfc: 'RFC 5798' },
  { number: 115, keyword: 'L2TP', name: 'Layer Two Tunneling Protocol', rfc: 'RFC 3931' },
  { number: 132, keyword: 'SCTP', name: 'Stream Control Transmission Protocol', rfc: 'RFC 9260' },
  { number: 136, keyword: 'UDPLite', name: 'Lightweight User Datagram Protocol', rfc: 'RFC 3828' },
  { number: 137, keyword: 'MPLS-in-IP', name: 'MPLS in IP', rfc: 'RFC 4023' },
  { number: 143, keyword: 'Ethernet', name: 'Ethernet over IP', rfc: 'RFC 8986' },
];

export interface ProtocolLookupResult {
  query: string;
  matches: IpProtocolEntry[];
  exact: IpProtocolEntry | null;
}

/** 按协议号或名称/关键字查询 (空查询返回全部) */
export function lookupProtocol(query: string): ProtocolLookupResult {
  const q = query.trim().toLowerCase();
  if (!q) return { query: q, matches: IP_PROTOCOLS, exact: null };
  if (/^\d+$/.test(q)) {
    const num = Number(q);
    const exact = IP_PROTOCOLS.find((p) => p.number === num) ?? null;
    return { query: q, matches: exact ? [ exact ] : [], exact };
  }
  const matches = IP_PROTOCOLS.filter((p) =>
    p.keyword.toLowerCase().includes(q)
    || p.name.toLowerCase().includes(q)
    || String(p.number) === q);
  return { query: q, matches, exact: matches.length === 1 ? matches[0] : null };
}

/** 协议号 -> 名称文本 */
export function protocolNameByNumber(num: number): string {
  const hit = IP_PROTOCOLS.find((p) => p.number === num);
  return hit ? `${hit.number} (${hit.keyword || hit.name})` : String(num);
}

export const PROTOCOL_QUICK = [ '6', '17', '1', 'icmp', 'TCP', 'gre' ];
