

import React, { useState, useEffect } from 'react';
// FIX: Imported Database type for stronger type safety with Supabase client.
import { supabase, Database } from '../utils/supabaseClient';
import { UserProfile } from '../types';

const AdminPanel: React.FC = () => {
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfiles = async () => {
      setLoading(true);
      setError(null);
      const { data, error } = await supabase
        .from('profiles')
        .select('*');

      if (error) {
        setError('Error al cargar los perfiles de usuario.');
        console.error(error);
      } else {
        setProfiles(data || []);
      }
      setLoading(false);
    };

    fetchProfiles();
  }, []); // Empty dependency array ensures this effect runs only once on mount.

  // FIX: Use a more specific type for `updates` to match the database schema (id is not updatable).
  const updateProfile = async (id: string, updates: Database['public']['Tables']['profiles']['Update']) => {
    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', id);

    if (error) {
      alert('Error al actualizar el perfil.');
      console.error(error);
    } else {
      // Refresh the list after update by re-fetching
      const { data, error: fetchError } = await supabase.from('profiles').select('*');
      if (fetchError) {
        setError('Error al recargar los perfiles.');
      } else {
        setProfiles(data || []);
      }
    }
  };

  const getStatusClasses = (status: UserProfile['status']) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-amber-100 text-amber-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-slate-100 text-slate-800';
    }
  };

  if (loading) return <div className="text-center p-8">Cargando usuarios...</div>;
  if (error) return <div className="text-center p-8 text-red-600">{error}</div>;

  return (
    <div className="bg-white p-6 rounded-xl shadow-md">
      <h2 className="text-xl font-bold text-slate-800 mb-6">Gestión de Usuarios</h2>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Correo Electrónico</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Rol Actual</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Estado</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {profiles.map((profile) => (
              <tr key={profile.id} className="hover:bg-slate-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{profile.email}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                    {profile.role === 'proprietario' ? (
                        <span className="font-semibold text-primary-dark">Propietario</span>
                    ) : (
                        <select
                            value={profile.role}
                            onChange={(e) => updateProfile(profile.id, { role: e.target.value as UserProfile['role'] })}
                            className="p-1 border-slate-300 rounded-md focus:ring-primary focus:border-primary"
                        >
                            <option value="administrador">Administrador</option>
                            <option value="visitante">Visitante</option>
                        </select>
                    )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusClasses(profile.status)}`}>
                    {profile.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                  {profile.status === 'pending' && profile.role !== 'proprietario' && (
                    <button
                      onClick={() => updateProfile(profile.id, { status: 'approved' })}
                      className="text-green-600 hover:text-green-900 font-semibold"
                    >
                      Aprobar
                    </button>
                  )}
                   {profile.status !== 'rejected' && profile.role !== 'proprietario' && (
                    <button
                      onClick={() => updateProfile(profile.id, { status: 'rejected' })}
                      className="text-red-600 hover:text-red-900 font-semibold"
                    >
                      Rechazar
                    </button>
                  )}
                   {profile.status === 'rejected' && profile.role !== 'proprietario' && (
                     <span className="text-slate-500">Rechazado</span>
                   )}
                   {profile.role === 'proprietario' && (
                       <span className="text-slate-500">N/A</span>
                   )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminPanel;