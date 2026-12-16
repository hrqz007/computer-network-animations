import {OSPF_LINKS,OSPF_LANS,ospfCost,ospfRouterId} from './ospfModel';
import type {OspfRouter,OspfConfig} from './ospfModel';
const cli=(port:string)=>port.replace('G','gigabitEthernet ');
export function ospfSetup(device:OspfRouter,config:OspfConfig){
 const links=OSPF_LINKS.filter(link=>link.a===device||link.b===device),lans=OSPF_LANS.filter(lan=>lan.owner===device);
 return 'enable\nconfigure terminal\nhostname '+device+'\nip routing\n'+links.map(link=>'interface '+cli(link.a===device?link.aPort:link.bPort)+'\n ip address '+(link.a===device?link.aIp:link.bIp)+' 255.255.255.252\n ip ospf network point-to-point\n ip ospf cost '+ospfCost(config,link.id)+'\n no shutdown\nexit\n').join('')+lans.map(lan=>'interface '+cli(lan.port)+'\n ip address '+lan.gateway+' 255.255.255.0\n ip ospf cost 1\n no shutdown\nexit\n').join('')+'router ospf 1\n router-id '+ospfRouterId(device)+'\n'+links.map(link=>' network '+link.network.split('/')[0]+' 0.0.0.3 area 0\n').join('')+lans.map(lan=>' network '+lan.network.split('/')[0]+' 0.0.0.255 area 0\n passive-interface '+cli(lan.port)+'\n').join('')+'end';
}
export function ospfFaultCommands(device:OspfRouter,config:OspfConfig,restore=false){const links=OSPF_LINKS.filter(link=>config.cuts.includes(link.id)&&(link.a===device||link.b===device));return links.length?'configure terminal\n'+links.map(link=>'interface '+cli(link.a===device?link.aPort:link.bPort)+'\n '+(restore?'no shutdown':'shutdown')+'\nexit\n').join('')+'end':null;}
