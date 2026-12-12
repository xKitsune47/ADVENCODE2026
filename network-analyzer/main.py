import ipaddress
import re
import socket
import struct
import subprocess
import time

INTERVAL = 5
ARP_ENTRY = re.compile(r"(\d+(?:\.\d+){3})\)?\s+(?:at\s+)?((?:[0-9a-f]{1,2}[:-]){5}[0-9a-f]{1,2})", re.I)
IGNORED_MACS = ("ff:ff:ff:ff:ff:ff", "00:00:00:00:00:00")
MDNS_ADDRESS = ("224.0.0.251", 5353)
PTR_ANSWER = re.compile(rb"\x00\x0c[\x00\x80]\x01.{4}\x00.([\x01-\x3f])", re.S)


def get_local_ip():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        sock.connect(("8.8.8.8", 80))
        return sock.getsockname()[0]


def scan(local_ip):
    network = ipaddress.ip_network(f"{local_ip}/24", strict=False)
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        sock.bind((local_ip, 0))
        for host in network.hosts():
            if str(host) != local_ip:
                try:
                    sock.sendto(b"\0", (str(host), 9))
                except OSError:
                    pass
    time.sleep(1)
    output = subprocess.run(["arp", "-a"], capture_output=True).stdout.decode(errors="ignore")
    devices = {}
    for ip, mac in ARP_ENTRY.findall(output):
        mac = mac.lower().replace("-", ":")
        address = ipaddress.ip_address(ip)
        if address in network and address != network.broadcast_address and mac not in IGNORED_MACS:
            devices[ip] = mac
    return devices


def build_query(ip):
    labels = ipaddress.ip_address(ip).reverse_pointer.split(".")
    qname = b"".join(bytes([len(label)]) + label.encode() for label in labels) + b"\0"
    return struct.pack(">6H", 0, 0, 1, 0, 0, 0) + qname + struct.pack(">2H", 12, 0x8001)


def parse_name(packet):
    match = PTR_ANSWER.search(packet)
    if not match:
        return ""
    label = packet[match.end():match.end() + match[1][0]]
    return "".join(char for char in label.decode("utf-8", errors="ignore") if char.isprintable())


def find_names(local_ip, ips):
    names = {}
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        sock.bind((local_ip, 0))
        sock.setsockopt(socket.IPPROTO_IP, socket.IP_MULTICAST_IF, socket.inet_aton(local_ip))
        for ip in ips:
            sock.sendto(build_query(ip), MDNS_ADDRESS)
        deadline = time.monotonic() + 1
        while (remaining := deadline - time.monotonic()) > 0:
            sock.settimeout(remaining)
            try:
                packet, (sender, _) = sock.recvfrom(9000)
            except OSError:
                continue
            name = parse_name(packet)
            if sender in ips and name:
                names[sender] = name
    return names


def main():
    names = {"(this device)": socket.gethostname()}
    while True:
        started = time.monotonic()
        try:
            local_ip = get_local_ip()
            devices = {**scan(local_ip), local_ip: "(this device)"}
            unnamed = [ip for ip, mac in devices.items() if mac not in names]
            if unnamed:
                try:
                    for ip, name in find_names(local_ip, unnamed).items():
                        names[devices[ip]] = name
                except OSError:
                    pass
            print(f"\n[{time.strftime('%H:%M:%S')}] Devices on the network: {len(devices)}")
            for ip in sorted(devices, key=ipaddress.ip_address):
                mac = devices[ip]
                print(f"  {ip:<15}  {mac:<17}  {names.get(mac, 'unknown')}")
        except OSError as error:
            print(f"\n[{time.strftime('%H:%M:%S')}] Scan failed, retrying: {error}")
        time.sleep(max(0, INTERVAL - (time.monotonic() - started)))


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nStopped.")
