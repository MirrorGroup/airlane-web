# Proxy IP Types Explained: The Basics You Should Know in 2027

Open any proxy provider's product page and you'll see a wall of terms: BGP server, UDP server, ISP native IP, ISP announced IP, residential native IP, static ISP, rotating residential, short-lived residential… Each word makes sense alone. Together they make nothing.

That's not your fault — it's the product page's fault. **These terms don't live on the same axis.** Some describe where the IP comes from, some describe how it's routed, some describe how long it lasts, and some aren't IP types at all — they're transport protocols. Vendors flatten all of it into one price list, so no structure survives.

This guide gives you a **three-axis model**: to decode any proxy IP product, you only need to know which value it takes on each of three axes. After this, a pitch like "UK native residential IP, $1.80 special" decomposes itself into verifiable technical specs.

---


![In this guide — Proxy IP Types Explained: The Basics You…](https://cdn.jsdelivr.net/gh/MirrorGroup/airlane-web@main/public/blog-images/proxy-ip-types-explained/points.en.svg)

## Why it's confusing: five dimensions flattened into one list

The terms actually come from **five different dimensions**:

| Dimension | Question it answers | Example terms |
| --- | --- | --- |
| IP origin | Whose network owns the address | Residential, ISP, datacenter, mobile |
| Routing | Who announces the prefix | BGP server, ISP announced |
| IP type | What databases classify it as | Residential / Hosting |
| Service model | How long it lasts, how it's billed | Static, rotating, short-lived |
| Transport | How traffic flows in and out | UDP, TCP, SOCKS5, HTTP |

A product table mashes all five together, creating the illusion that "BGP server" and "residential IP" are mutually exclusive options. In reality a single server can announce an ISP-registered prefix via BGP, then sell you SOCKS5 access to that residential-looking IP. **These aren't competing choices — they're different facets of the same product.**

## First, eliminate two terms that aren't IP types at all

### BGP server: a routing property, not an IP class

BGP (Border Gateway Protocol) is how autonomous systems exchange routing information — carriers and datacenters use it to tell the internet "these prefixes are reachable through me." A "BGP server" is IDC marketing for a box with multi-carrier BGP peering or bring-your-own-IP announcement.

It describes **routing capability**: multiple upstreams, dynamic path selection, redundancy. It makes **zero claims about IP type** — a BGP server might run datacenter IPs or announce an ISP-registered block. "It's BGP" implies nothing about "it's residential."

### UDP server: a transport protocol, definitely not an IP class

UDP vs TCP in one line: TCP opens a connection, guarantees delivery, retransmits; UDP just sends — no guarantees, lower latency (DNS, [QUIC](/blog/what-is-quic-leak), games, and real-time media all ride UDP).

"UDP server" only means **this box passes UDP traffic**. It can be a datacenter IP, sit behind BGP, carry ISP attributes — orthogonal dimensions again. Note: if your workload needs UDP forwarding (QUIC tunneling, gaming), confirm it explicitly before buying — many residential proxies only support TCP.

## The three-axis model: a decoder for any proxy product

Compress five dimensions into three axes:

![The 3-axis model of proxy IPs: identity (hosting/ISP/residential/mobile), lifecycle (static/rotating/short-lived), connectivity (HTTP/SOCKS5/UDP). A product is one pick per axis — e.g., UK + Residential + Static + SOCKS5](https://cdn.jsdelivr.net/gh/MirrorGroup/airlane-web@main/public/blog-images/proxy-ip-types-explained/ip-axes.en.svg)

**Axis 1 · IP identity**: whose network the exit belongs to. Datacenter IPs are cheap and abundant but obviously fake; ISP ASN IPs belong to telecom carriers; Residential comes from real home broadband; Mobile comes from cellular networks. This axis determines what the target site thinks you are.

**Axis 2 · lifecycle**: how long one IP stays yours. Static means fixed long-term — for a stable identity. Rotating changes per request or session — for many dispersed requests. Short-lived survives minutes to hours — for one-off tasks.

**Axis 3 · connectivity**: how your client attaches. HTTP/HTTPS proxies carry web traffic; [SOCKS5](/blog/socks5-vs-vps-vpn) is protocol-agnostic and can forward TCP and UDP — but verify UDP is actually allowed.

One pick per axis gives you a complete spec: `UK + Residential + Static + SOCKS5` carries far more information than "UK native residential IP" — **marketing names usually only describe the identity axis and omit lifecycle and connectivity entirely.**

## "ISP" and "residential": decoding the four most abused terms

The identity axis is the most valuable — and the most abused. What the four high-frequency terms actually mean:

**ISP native IP**: the IP's registration/ownership traces to the target country's ISP, and it's recognized as a local carrier network. But "native" isn't a technical standard — every vendor defines it differently. Verify by checking ASN ownership, WHOIS registrant, and the BGP announcing party.

**ISP announced IP**: the prefix is registered to an ISP but licensed to a datacenter, which announces it via BGP. IP databases may classify it as ISP or Hosting — **"announced" describes routing behavior and guarantees nothing about residential status.**

**Residential native IP**: closest to a real household — the IP comes from a local ISP's home broadband, the ASN belongs to a carrier, and the exit is genuinely behind a home router. Used for geo-localized testing and compliant social-media/e-commerce operations. Note that home broadband IPs are often dynamic — reconnect and the address changes.

**ISP residential IP (ISP Residential Proxy)**: the trap. Market convention means "a static proxy IP on an ISP ASN" — you get HTTP/SOCKS5 credentials, **but the backend server may sit in a datacenter, not a home router**. It looks residential and registers as ISP, while actually being hosted static infrastructure.

The unified principle underneath: **an IP's ASN, its physical deployment, and its database classification are three independent facts**. One IP can simultaneously be "ASN: British Telecom + deployed in a Frankfurt datacenter + classified ISP + sold as a static SOCKS5 proxy." A lookup site showing "ISP" proves nothing about a genuine home-broadband exit.

## The four product forms: split by lifecycle and billing, not quality

Residential/ISP proxy tiers are just **lifecycle × billing mode** permutations:

| Form | Lifecycle | Billing | Best for |
| --- | --- | --- | --- |
| Long-term static ISP | Fixed, per rental period | Per IP + duration | Long-running identity-bound work |
| Rotating residential | Rotating | Per GB | High-volume dispersed requests, geo coverage |
| Premium rotating residential | Rotating (curated pool) | Per GB, higher rate | Better hit rates — "premium" is a product tier, not a standard |
| Short-lived residential | Short-lived | Per IP | One-off checks, quick tests |

The question isn't "which is best" but "where does my workload sit on the lifecycle axis" — rent per IP for a stable identity, pay per GB for volume, pay per IP for one-offs.

## Scenario mapping: which workload pairs with which spec

| Workload | Recommended spec | Why |
| --- | --- | --- |
| Self-hosted VPN / proxy exit | BGP VPS + datacenter IP | You need bandwidth, routing, UDP — not residential identity |
| Long-term fixed business egress | ISP + Static + SOCKS5 | Bindable stable IP, more credible than hosting |
| Market research / multi-region testing | Residential + Rotating | Coverage, cost-efficient per GB |
| E-commerce admin / social account ops | ISP or Residential + Static | A fixed network environment beats frequent IP hopping |
| One-off verification / quick tasks | Residential + Short-lived | Disposable, cheapest per unit |

One honest caveat: **IP type does not guarantee account safety.** Social and e-commerce risk engines weigh behavior patterns, device fingerprints, and login history — the best residential IP won't save bot-like behavior. IP is only the "environment" variable.

## The procurement checklist: ignore names, demand evidence

Marketing terms are free; technical facts aren't. Before paying, get (or verify) these:

| Check | What it confirms |
| --- | --- |
| ASN + WHOIS | Who registers the block, which carrier owns the ASN |
| BGP origin ASN | Who actually announces the prefix (check [BGP.Tools](https://bgp.tools) / RIPEstat) |
| IP type databases | Whether ipinfo et al. mark it Residential or Hosting |
| Dedicated/shared | Whether the same IP is sold to other customers |
| Static duration | How long "static" is guaranteed to hold |
| Protocols + UDP | HTTP/SOCKS5, and whether UDP is truly forwarded |
| Concurrency + limits | Max connections, bandwidth caps |
| Abuse history | AbuseIPDB records for the IP |

## How PoolVIP plays it: group-buy the IPs, policy-tree the usage

The most direct payoff of the three-axis model is **buying only the combination you need**. Residential proxy pricing cooperates nicely: rotating residential bills per GB and isn't cheap — blindly routing all your traffic through it burns money fast.

[PoolVIP](https://poolvip.airlane.cloud) runs a group-buy model: residential proxy IPs, ISP IPs, and VPS routes are pooled at shared cost, so one subscription-tier contribution buys you wholesale-grade resources. The bigger lever is the AirLane integration — **routes you pool on PoolVIP import into AirLane's exit pool in one tap**, then AirLane's visual policy tree decides which traffic takes which line:

- Traffic that needs a residential identity (targets hostile to datacenter IPs) → routed to the residential exit
- Everything else → cheap ordinary routes that don't burn per-GB residential bandwidth

**Group-buy makes it cheap to own; the policy tree makes it cheap to use** — per-GB residential traffic gets spent only on requests that genuinely need it. That's the three-axis model applied to cost optimization.

## Bottom line

Next time a proxy product page throws "native," "residential," and "premium" at you, ask three questions: **what's the identity (whose network), how long does it last (fixed or rotating), how do I connect (HTTP or SOCKS5 — does UDP pass?)** A spec assembled from one pick per axis beats any marketing name.

*Related: [What is an IP address and why it matters](/blog/what-is-an-ip-address) · [SOCKS5 vs VPS vs VPN](/blog/socks5-vs-vps-vpn) · [VPN, proxy, or Tor — which should you use](/blog/vpn-vs-proxy-vs-tor)*
