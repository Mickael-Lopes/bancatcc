import {
  Bell,
  CalendarCheck,
  CalendarClock,
  CalendarRange,
  ClipboardCheck,
  DoorOpen,
  FilePlus2,
  FileText,
  LayoutDashboard,
  Send,
  Users,
} from 'lucide-react';
import type { ItemMenu } from '../components/Sidebar';
import type { PerfilUsuario } from '../models/Usuario';

const painel: ItemMenu = { caminho: '/', rotulo: 'Painel inicial', icone: LayoutDashboard };
const notificacoes: ItemMenu = { caminho: '/notificacoes', rotulo: 'Notificações', icone: Bell };

export const menusPorPerfil: Record<PerfilUsuario, ItemMenu[]> = {
  ALUNO: [
    painel,
    { caminho: '/meu-tcc', rotulo: 'Meu TCC', icone: FileText },
    { caminho: '/envio-pdf', rotulo: 'Envio do PDF', icone: FilePlus2 },
    { caminho: '/solicitar-banca', rotulo: 'Solicitar banca', icone: Send },
    notificacoes,
  ],
  PROFESSOR: [
    painel,
    { caminho: '/orientacoes', rotulo: 'Orientações', icone: FileText },
    { caminho: '/avaliacoes', rotulo: 'Minhas bancas', icone: ClipboardCheck },
    { caminho: '/disponibilidade', rotulo: 'Disponibilidade', icone: CalendarClock },
    notificacoes,
  ],
  COORDENADOR: [
    painel,
    { caminho: '/agenda', rotulo: 'Agenda de bancas', icone: CalendarCheck },
    { caminho: '/salas', rotulo: 'Salas', icone: DoorOpen },
    { caminho: '/periodos', rotulo: 'Períodos letivos', icone: CalendarRange },
    { caminho: '/professores', rotulo: 'Professores', icone: Users },
    notificacoes,
  ],
};
