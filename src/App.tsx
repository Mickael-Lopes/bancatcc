import { BrowserRouter, Route, Routes } from 'react-router-dom';
import SessaoProvider from './contexts/SessaoProvider';
import LayoutPrincipal from './layouts/LayoutPrincipal';
import RotaProtegida from './layouts/RotaProtegida';
import AgendaBancas from './pages/AgendaBancas';
import AtaBanca from './pages/AtaBanca';
import Disponibilidade from './pages/Disponibilidade';
import AvaliacaoBanca from './pages/AvaliacaoBanca';
import EnvioPdf from './pages/EnvioPdf';
import Login from './pages/Login';
import MeuTcc from './pages/MeuTcc';
import Orientacoes from './pages/Orientacoes';
import SolicitarBanca from './pages/SolicitarBanca';
import NaoEncontrada from './pages/NaoEncontrada';
import Notificacoes from './pages/Notificacoes';
import Painel from './pages/Painel';
import Periodos from './pages/Periodos';
import Professores from './pages/Professores';
import Salas from './pages/Salas';

export default function App() {
  return (
    <SessaoProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            element={
              <RotaProtegida>
                <LayoutPrincipal />
              </RotaProtegida>
            }
          >
            <Route index element={<Painel />} />
            <Route
              path="meu-tcc"
              element={
                <RotaProtegida perfis={['ALUNO']}>
                  <MeuTcc />
                </RotaProtegida>
              }
            />
            <Route
              path="envio-pdf"
              element={
                <RotaProtegida perfis={['ALUNO']}>
                  <EnvioPdf />
                </RotaProtegida>
              }
            />
            <Route
              path="solicitar-banca"
              element={
                <RotaProtegida perfis={['ALUNO']}>
                  <SolicitarBanca />
                </RotaProtegida>
              }
            />
            <Route
              path="orientacoes"
              element={
                <RotaProtegida perfis={['PROFESSOR']}>
                  <Orientacoes />
                </RotaProtegida>
              }
            />
            <Route
              path="avaliacoes"
              element={
                <RotaProtegida perfis={['PROFESSOR']}>
                  <AvaliacaoBanca />
                </RotaProtegida>
              }
            />
            <Route
              path="disponibilidade"
              element={
                <RotaProtegida perfis={['PROFESSOR']}>
                  <Disponibilidade />
                </RotaProtegida>
              }
            />
            <Route path="bancas/:id/ata" element={<AtaBanca />} />
            <Route path="notificacoes" element={<Notificacoes />} />
            <Route
              path="agenda"
              element={
                <RotaProtegida perfis={['COORDENADOR']}>
                  <AgendaBancas />
                </RotaProtegida>
              }
            />
            <Route
              path="salas"
              element={
                <RotaProtegida perfis={['COORDENADOR']}>
                  <Salas />
                </RotaProtegida>
              }
            />
            <Route
              path="periodos"
              element={
                <RotaProtegida perfis={['COORDENADOR']}>
                  <Periodos />
                </RotaProtegida>
              }
            />
            <Route
              path="professores"
              element={
                <RotaProtegida perfis={['COORDENADOR']}>
                  <Professores />
                </RotaProtegida>
              }
            />
            <Route path="*" element={<NaoEncontrada />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SessaoProvider>
  );
}
