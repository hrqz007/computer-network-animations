import {CAMPUS_LINKS,CAMPUS_LANS} from './ripCampusModel';
import type {CampusRouter,CampusLinkId} from './ripCampusModel';
const cliPort=(port:string)=>port.replace('G','gigabitEthernet ');
export function campusSetup(device:CampusRouter){
 const ports=CAMPUS_LINKS.filter(link=>link.a===device||link.b===device).map(link=>({port:link.a===device?link.aPort:link.bPort,ip:link.a===device?link.aIp:link.bIp,mask:'255.255.255.252'}));
 const lans=CAMPUS_LANS.filter(lan=>lan.owner===device);ports.push(...lans.map(lan=>({port:lan.port,ip:lan.gateway,mask:'255.255.255.0'})));
 return 'enable\nconfigure terminal\nhostname '+device+'\nip routing\n'+ports.map(item=>'interface '+cliPort(item.port)+'\n ip address '+item.ip+' '+item.mask+'\n no shutdown\nexit\n').join('')+'router rip\n version 2\n no auto-summary\n network 10.0.0.0\n'+lans.map(lan=>' network '+lan.network.split('/')[0]+'\n').join('')+'end';
}
export function campusFaultCommands(device:CampusRouter,cuts:readonly CampusLinkId[],restore=false){
 const ports=CAMPUS_LINKS.filter(link=>cuts.includes(link.id)&&(link.a===device||link.b===device)).map(link=>link.a===device?link.aPort:link.bPort);
 return ports.length?'configure terminal\n'+ports.map(port=>'interface '+cliPort(port)+'\n '+(restore?'no shutdown':'shutdown')+'\nexit\n').join('')+'end':null;
}
