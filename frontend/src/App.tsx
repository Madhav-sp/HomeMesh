import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import DeviceDetails from "./pages/DeviceDetails";
import Login from "./pages/Login";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { SidebarProvider } from "./context/SidebarContext";
import Register from "./pages/Register";
import Upload from "./pages/Upload";
import Photos from "./pages/Photos";
import Files from "./pages/Files";
import Compute from "./pages/Compute";
import JoinNode from "./pages/JoinNode";
import MeshLab from "./pages/MeshLab";

function App() {
  return (
    <AuthProvider>
      <SidebarProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/join" element={<JoinNode />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/devices/:deviceId"
            element={
              <ProtectedRoute>
                <DeviceDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/upload"
            element={
              <ProtectedRoute>
                <Upload />
              </ProtectedRoute>
            }
          />
          <Route
            path="/photos"
            element={
              <ProtectedRoute>
                <Photos />
              </ProtectedRoute>
            }
          />
          <Route
            path="/files"
            element={
              <ProtectedRoute>
                <Files />
              </ProtectedRoute>
            }
          />
          <Route
            path="/compute"
            element={
              <ProtectedRoute>
                <Compute />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mesh-lab"
            element={
              <ProtectedRoute>
                <MeshLab />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
      </SidebarProvider>
    </AuthProvider>
  );
}

export default App;