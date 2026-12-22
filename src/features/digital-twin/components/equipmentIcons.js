import { createElement } from 'react';
import {
  Battery,
  BatteryCharging,
  CircuitBoard,
  Cpu,
  Database,
  Droplets,
  Fan,
  Fuel,
  Gauge,
  Monitor,
  MonitorCog,
  Network,
  PanelsTopLeft,
  Server,
  ShieldCheck,
  Snowflake,
  Waves,
} from 'lucide-react';

const icons = {
  'SERVER RACK': Server,
  'GPU SERVER RACK': Cpu,
  'STORAGE RACK': Database,
  'NETWORK EQUIPMENT': Network,
  UPS: BatteryCharging,
  BATTERY: Battery,
  SWITCHGEAR: CircuitBoard,
  PDU: CircuitBoard,
  'TRANSFER SWITCH': CircuitBoard,
  'BACKUP GENERATOR': Fuel,
  'PRECISION AIR COOLING': Fan,
  'COOLANT DISTRIBUTION UNIT': Droplets,
  CHILLER: Snowflake,
  'COOLING PUMP': Gauge,
  'HEAT EXCHANGER': Waves,
  'NOC OPERATOR CONSOLE': MonitorCog,
  'SOC OPERATOR CONSOLE': ShieldCheck,
  'NOC VIDEO WALL': PanelsTopLeft,
  'SOC VIDEO WALL': PanelsTopLeft,
};
export function EquipmentIcon({ type, ...props }) {
  return createElement(icons[type] ?? Monitor, props);
}
