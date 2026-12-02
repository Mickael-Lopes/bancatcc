import { BrowserRouter, Route, Routes } from 'react-router-dom';
import SessaoProvider from './contexts/SessaoProvider';
import LayoutPrincipal from './layouts/LayoutPrincipal';
import RotaProtegida from './layouts/RotaProtegida';
import Login from './pages/Login';
import NaoEncontrada from './pages/NaoEncontrada';
import Painel from './pages/Painel';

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
            <Route path="*" element={<NaoEncontrada />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SessaoProvider>
  );
}
