export const portsRouterConfig=`enable
configure terminal
hostname R1
interface gigabitEthernet 0/0
 ip address 192.168.10.1 255.255.255.0
 no shutdown
exit
interface gigabitEthernet 0/1
 ip address 192.168.20.1 255.255.255.0
 no shutdown
end
show ip interface brief
show ip route`;
export const portsSwitchConfig=`enable
show interfaces status
show mac address-table`;
export const portsPcChecks=`ipconfig
ping 192.168.10.1
ping 192.168.20.20`;
