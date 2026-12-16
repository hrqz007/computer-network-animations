import type {FragmentConfig} from './fragmentModel';
export type FragmentDevice='A'|'R1'|'R2';
export function fragmentSetup(device:FragmentDevice,config:FragmentConfig){
 const ports=device==='A'?[['0/0','192.168.10.10','255.255.255.0']]:device==='R1'?[['0/0','192.168.10.1','255.255.255.0'],['0/1','10.0.12.1','255.255.255.252']]:[['0/0','10.0.12.2','255.255.255.252'],['0/1','192.168.20.1','255.255.255.0']];
 return 'enable\nconfigure terminal\nhostname '+device+'\n'+ports.map(([port,ip,mask])=>'interface gigabitEthernet '+port+'\n ip address '+ip+' '+mask+'\n'+(device==='R1'&&port==='0/1'?' ip mtu '+config.mtu+'\n':'')+' no shutdown\nexit\n').join('')+(device==='A'?'ip route 0.0.0.0 0.0.0.0 192.168.10.1':device==='R1'?'ip route 192.168.20.0 255.255.255.0 10.0.12.2':'ip route 192.168.10.0 255.255.255.0 10.0.12.1')+'\nend\nshow ip interface brief\nshow ip route';
}
export function fragmentPingAnswers(config:FragmentConfig){return 'A# ping\nProtocol [ip]: <回车>\nTarget IP address: 192.168.20.20\nRepeat count [5]: 1\nDatagram size [100]: '+config.total+'\nTimeout in seconds [2]: <回车>\nExtended commands [n]: y\nSource address or interface: 192.168.10.10\nType of service [0]: <回车>\nSet DF bit in IP header? [no]: '+(config.df?'yes':'no')+'\n其余询问：按默认值完成；以当前设备实际提示为准';}
