
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { supabase } from './utils/supabaseClient';
import { Session } from '@supabase/supabase-js';
import { Worker, Service, Availability, View, ServiceStatus, UserProfile } from './types';
import { WORK_DAYS } from './constants';
import Header from './components/Header';
import WorkerManagement from './components/WorkerManagement';
import WeeklySchedule from './components/WeeklySchedule';
import PayrollReport from './components/PayrollReport';
import ConfirmationModal from './components/ConfirmationModal';
import CancellationModal from './components/CancellationModal';
import CalendarView from './components/CalendarView';
import ReportsView from './components/ReportsView';
import Auth from './components/Auth';
import AdminPanel from './components/AdminPanel';

const App: React.FC = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [dataLoadedForUser, setDataLoadedForUser] = useState<string | null>(null);

  const [workers, setWorkers] = useState<Worker[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [availability, setAvailability] = useState<Availability>({});
  
  const [currentView, setCurrentView] = useState<View>(View.Schedule);
  const [currentDate, setCurrentDate] = useState(new Date());

  const [workerToDelete, setWorkerToDelete] = useState<Worker | null>(null);
  const [serviceToDelete, setServiceToDelete] = useState<Service | null>(null);
  const [serviceToCancel, setServiceToCancel] = useState<Service | null>(null);
  const [serviceToReschedule, setServiceToReschedule] = useState<Omit<Service, 'id' | 'isCancelled' | 'cancellationType' | 'reimbursement' | 'serviceStatus' | 'cancellationReason'> | null>(null);
  const [originalServiceToCancelOnReschedule, setOriginalServiceToCancelOnReschedule] = useState<Service | null>(null);


  const fetchData = useCallback(async () => {
    setLoading(true);

    const fetchWorkers = async () => {
      const { data, error } = await supabase.from('workers').select('*');
      if (error) console.error('Error fetching workers:', error.message);
      else setWorkers(data || []);
    };

    const fetchServices = async () => {
      const { data, error } = await supabase.from('services').select('*').order('serviceDate', { ascending: false });
      if (error) console.error('Error fetching services:', error.message);
      else setServices(data || []);
    };
    
    const fetchAvailability = async () => {
        const { data, error } = await supabase.from('availability').select('worker_id, available_date');
        if (error) {
            console.error('Error fetching availability', error.message);
        } else {
            const availabilityMap: Availability = {};
            (data || []).forEach(item => {
                if (!availabilityMap[item.worker_id]) {
                    availabilityMap[item.worker_id] = [];
                }
                availabilityMap[item.worker_id].push(item.available_date);
            });
            setAvailability(availabilityMap);
        }
    };

    await Promise.all([fetchWorkers(), fetchServices(), fetchAvailability()]);
    setLoading(false);
  }, []);

  // Definitive, robust useEffect for authentication handling.
  // This logic is resilient to network hiccups during token refreshes.
  useEffect(() => {
    // We start loading to check for an active session.
    setLoading(true);

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session);

      // A SIGNED_OUT event is the cleanest way to reset the app state.
      if (event === 'SIGNED_OUT') {
        setUserProfile(null);
        setDataLoadedForUser(null);
        setLoading(false);
        return;
      }

      // For any other event that provides a session (INITIAL_SESSION, SIGNED_IN, TOKEN_REFRESHED),
      // we need to ensure we have a valid user profile.
      if (session) {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
        
        // CRITICAL FIX: If for any reason we have a session but cannot get a profile
        // (e.g., network error on refocus, deleted user), we must sign out to prevent a broken state.
        if (error || !profile) {
          console.error('Could not fetch profile for an active session. Signing out for safety.', error?.message);
          // This will trigger the 'SIGNED_OUT' event, which correctly cleans up the state.
          await supabase.auth.signOut();
        } else {
          // We successfully got a profile.
          setUserProfile(profile);
          // We are done with the authentication part of loading. The data loading effect will take over if needed.
          setLoading(false);
        }
      } else {
        // No session, so we are not logged in. Stop the initial loading.
        setLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []); // This MUST run only once to set up the listener.


  // This effect is responsible for loading the main application data.
  // It triggers ONLY when an approved user is identified and their data hasn't been loaded yet.
  const userStatus = userProfile?.status;
  const userId = userProfile?.id;
  useEffect(() => {
    // Check if we have an approved user and if we haven't already loaded data for them.
    if (userStatus === 'approved' && userId && dataLoadedForUser !== userId) {
      fetchData(); // This function handles its own loading state (sets it to true, then false).
      setDataLoadedForUser(userId); // Mark that we have loaded data for this user.
    }
  }, [userStatus, userId, dataLoadedForUser, fetchData]);


  useEffect(() => {
    if (services.length === 0) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0); // compare dates only

    const servicesToUpdate = services.filter(service => {
      const serviceDate = new Date(service.serviceDate); // Assumes YYYY-MM-DD
      serviceDate.setUTCHours(0, 0, 0, 0);
      return serviceDate < today && service.serviceStatus !== 'Terminado' && service.serviceStatus !== 'Cancelado'
    });

    if (servicesToUpdate.length > 0) {
      const updates = servicesToUpdate.map(service =>
        supabase
          .from('services')
          .update({ serviceStatus: 'Terminado' as ServiceStatus })
          .eq('id', service.id)
      );

      Promise.all(updates).then((results) => {
        const hadError = results.some(res => res.error);
        if (hadError) {
          console.error('Error auto-updating some service statuses. Refetching all data.');
          fetchData(); // Fallback to refetching on error
        } else {
          // On success, update local state to avoid re-fetching and causing a loop
          const updatedIds = new Set(servicesToUpdate.map(s => s.id));
          setServices(prevServices =>
            prevServices.map(s =>
              updatedIds.has(s.id) ? { ...s, serviceStatus: 'Terminado' } : s
            )
          );
        }
      });
    }
  }, [services, fetchData]);


  const getWeekStart = (date: Date): Date => {
    const d = new Date(date);
    const day = d.getDay();
    const daysToSubtract = day === 0 ? 6 : day - 1;
    d.setDate(d.getDate() - daysToSubtract);
    d.setHours(0, 0, 0, 0);
    return d;
  };

  const weekStart = useMemo(() => getWeekStart(currentDate), [currentDate]);

  const addWorker = async (name: string) => {
    const trimmedName = name.trim();
    if (trimmedName === '') return;

    if (workers.some(worker => worker.name.toLowerCase() === trimmedName.toLowerCase())) {
      alert('Error: Ya existe un trabajador con ese nombre. Por favor, elija un nombre único.');
      return;
    }
    
    const { data, error } = await supabase
      .from('workers')
      .insert([{ name: trimmedName }])
      .select();
      
    if (error) {
      console.error('Error adding worker:', error);
      alert('Hubo un error al agregar al trabajador.');
    } else if (data) {
      setWorkers(prev => [...prev, data[0]]);
    }
  };

  const requestDeleteWorker = (worker: Worker) => {
    setWorkerToDelete(worker);
  };
  
  const confirmDeleteWorker = async () => {
    if (!workerToDelete) return;
    
    const { error } = await supabase.from('workers').delete().eq('id', workerToDelete.id);
    
    if (error) {
      console.error('Error deleting worker:', error);
      alert('Hubo un error al eliminar al trabajador.');
    } else {
      setWorkers(prevWorkers => prevWorkers.filter(worker => worker.id !== workerToDelete.id));
      // Availability is handled by cascade delete in Supabase
    }

    setWorkerToDelete(null);
  };
  
  const cancelDeleteWorker = () => {
    setWorkerToDelete(null);
  };
  
  const addService = async (service: Omit<Service, 'id'>) => {
    const { data, error } = await supabase
      .from('services')
      .insert([service])
      .select();

    if (error) {
      console.error('Error adding service:', error);
      alert('Hubo un error al crear el servicio.');
    } else if (data) {
      setServices(prev => [data[0], ...prev]);
      // If we were rescheduling, now cancel the original service.
      if (originalServiceToCancelOnReschedule) {
          await updateService({
              ...originalServiceToCancelOnReschedule,
              isCancelled: true,
              cancellationType: 'standard',
              serviceStatus: 'Cancelado',
              cancellationReason: 'rescheduled',
          });
          setOriginalServiceToCancelOnReschedule(null); // Reset state
      }
    }
  };
  
  const updateService = async (updatedService: Service) => {
    const { id, ...serviceData } = updatedService;
    
    // Clone the service data to create a mutable payload.
    const updatePayload = { ...serviceData };

    // FIX: The database silently rejects updates containing an empty `payments` array.
    // This was causing cancellations, edits, and rescheduling to fail.
    // By removing the `payments` key from the payload if it's an empty array,
    // we ensure the update query is valid.
    if (Array.isArray(updatePayload.payments) && updatePayload.payments.length === 0) {
      delete (updatePayload as Partial<Omit<Service, 'id'>>).payments;
    }

    const { data, error } = await supabase
      .from('services')
      .update(updatePayload) // Use the sanitized payload
      .eq('id', id)
      .select();

    if (error) {
        console.error('Error updating service:', error);
        alert('Hubo un error al actualizar el servicio.');
    } else if (data) {
        setServices(prevServices =>
            prevServices.map(service =>
                service.id === updatedService.id ? data[0] : service
            )
        );
    }
  };
  
  const requestDeleteService = (service: Service) => {
    setServiceToDelete(service);
  };

  const confirmDeleteService = async () => {
    if (!serviceToDelete) return;
    const { error } = await supabase.from('services').delete().eq('id', serviceToDelete.id);
    if (error) {
      console.error('Error deleting service:', error);
      alert('Hubo un error al eliminar el servicio.');
    } else {
      setServices(prevServices => prevServices.filter(s => s.id !== serviceToDelete.id));
    }
    setServiceToDelete(null);
  };

  const cancelDeleteService = () => {
    setServiceToDelete(null);
  };

  const requestCancelService = (service: Service) => {
    setServiceToCancel(service);
  };
  
  const confirmCancelService = (details: { type: 'standard' | 'last-minute'; reimbursement: number }) => {
    if (!serviceToCancel) return;
    
    // FIX: Get the most up-to-date version of the service from the state array.
    // This ensures that flags like `clientRefundNeeded` set in the modal are not lost.
    const currentServiceState = services.find(s => s.id === serviceToCancel.id);
    if (!currentServiceState) return; // Should not happen

    updateService({
      ...currentServiceState, // Use the fresh state
      isCancelled: true,
      cancellationType: details.type,
      reimbursement: details.reimbursement > 0 ? details.reimbursement : undefined,
      serviceStatus: 'Cancelado',
    });
    setServiceToCancel(null);
  };

  const cancelCancelService = () => {
    setServiceToCancel(null);
  };

  const requestRescheduleService = (service: Service) => {
    // FIX: Don't cancel the service immediately. Just set the state to open the modal.
    // The cancellation will happen in `addService` after the new service is created.
    setOriginalServiceToCancelOnReschedule(service);
    const { id, isCancelled, cancellationType, reimbursement, serviceStatus, cancellationReason, clientRefundNeeded, ...rescheduleData } = service;
    setServiceToReschedule({ ...rescheduleData, workerIds: [] });
  };

  const handleSetServiceToReschedule = (
    serviceData: Omit<Service, 'id' | 'isCancelled' | 'cancellationType' | 'reimbursement' | 'serviceStatus' | 'cancellationReason'> | null
  ) => {
    setServiceToReschedule(serviceData);
    // If the modal is being closed (serviceData is null), cancel the reschedule process.
    if (serviceData === null) {
      setOriginalServiceToCancelOnReschedule(null);
    }
  };

  const markServiceAsFinished = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId);
    if(service) {
      updateService({ ...service, serviceStatus: 'Terminado' as ServiceStatus });
    }
  };

  const setDbAvailability = async (newAvailability: Availability) => {
    setAvailability(newAvailability); // Optimistic UI update
    
    const weekDateStrings = WORK_DAYS.map(dayInfo => {
        const date = new Date(weekStart);
        date.setDate(weekStart.getDate() + dayInfo.dayIndex - 1);
        return date.toISOString().split('T')[0];
    });

    // Delete existing availability for the current week for all workers
    const { error: deleteError } = await supabase
        .from('availability')
        .delete()
        .in('available_date', weekDateStrings);

    if (deleteError) {
        console.error('Error clearing old availability:', deleteError);
        fetchData(); // Revert optimistic update
        return;
    }

    // Insert new availability
    const recordsToInsert: { worker_id: string; available_date: string }[] = [];
    Object.entries(newAvailability).forEach(([workerId, dates]) => {
        dates.forEach(date => {
            if (weekDateStrings.includes(date)) {
                recordsToInsert.push({ worker_id: workerId, available_date: date });
            }
        });
    });

    if (recordsToInsert.length > 0) {
        const { error: insertError } = await supabase.from('availability').insert(recordsToInsert);
        if (insertError) {
            console.error('Error saving new availability:', insertError);
            fetchData(); // Revert
        }
    }
  };


  const renderView = () => {
    if (loading) {
      return (
        <div className="text-center p-10 flex flex-col items-center justify-center h-64">
          <p className="text-slate-600 text-lg mb-2">Cargando...</p>
          <div className="w-24 h-1 bg-primary-light/50 rounded-full overflow-hidden">
            <div className="w-1/3 h-full bg-primary animate-loading-bar"></div>
          </div>
          <style>{`
            @keyframes loading-bar {
              0% { transform: translateX(-100%); }
              100% { transform: translateX(300%); }
            }
            .animate-loading-bar {
              animation: loading-bar 1.5s infinite linear;
            }
          `}</style>
        </div>
      );
    }
    if (userProfile?.status === 'pending') {
      return (
        <div className="text-center p-10 bg-white rounded-lg shadow-md max-w-md mx-auto mt-10">
          <h2 className="text-2xl font-bold text-slate-800 mb-4">Cuenta Pendiente de Aprobación</h2>
          <p className="text-slate-600">
            Tu cuenta ha sido registrada, pero necesita ser aprobada por el propietario.
            Por favor, espera a que tu cuenta sea activada.
          </p>
        </div>
      );
    }
    
    const userRole = userProfile?.role || 'visitante';
    
    switch(currentView) {
      case View.AdminPanel:
        return userRole === 'proprietario' ? <AdminPanel /> : <p>Acceso denegado.</p>;
      case View.Workers:
        return <WorkerManagement workers={workers} addWorker={addWorker} deleteWorker={requestDeleteWorker} userRole={userRole} />;
      case View.Payroll:
        return <PayrollReport workers={workers} services={services} weekStart={weekStart} />;
      case View.Calendar:
        return <CalendarView 
                workers={workers}
                services={services}
                addService={addService}
                updateService={updateService}
                deleteService={requestDeleteService}
                requestCancelService={requestCancelService}
                requestRescheduleService={requestRescheduleService}
                serviceToReschedule={serviceToReschedule}
                setServiceToReschedule={handleSetServiceToReschedule}
                userRole={userRole}
                />;
      case View.Reports:
        return <ReportsView 
                workers={workers}
                services={services}
                updateService={updateService}
                userRole={userRole}
                />;
      case View.Schedule:
      default:
        return <WeeklySchedule 
                workers={workers} 
                services={services}
                availability={availability}
                setAvailability={setDbAvailability}
                addService={addService}
                updateService={updateService}
                deleteService={requestDeleteService}
                requestCancelService={requestCancelService}
                requestRescheduleService={requestRescheduleService}
                weekStart={weekStart}
                serviceToReschedule={serviceToReschedule}
                setServiceToReschedule={handleSetServiceToReschedule}
                markServiceAsFinished={markServiceAsFinished}
                userRole={userRole}
                />;
    }
  };
  
  const handleDateChange = (direction: 'prev' | 'next') => {
    setCurrentDate(prevDate => {
        const newDate = new Date(prevDate);
        newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
        return newDate;
    });
  };

  if (!session) {
    return <Auth />;
  }

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800">
      <Header setCurrentView={setCurrentView} currentView={currentView} userRole={userProfile?.role} />
      <main className="p-4 sm:p-6 lg:p-8">
        <div className="max-w-screen-2xl mx-auto">
          {userProfile?.status === 'approved' ? (
            <>
              <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{currentView}</h1>
                {currentView === View.Schedule || currentView === View.Payroll ? (
                    <div className="flex items-center gap-2">
                        <button onClick={() => handleDateChange('prev')} className="p-2 rounded-md bg-white border border-slate-200 shadow-sm hover:bg-slate-50 transition-colors">&lt;</button>
                        <span className="text-lg font-medium text-slate-700 hidden sm:block">
                            Semana del {weekStart.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}
                        </span>
                        <button onClick={() => handleDateChange('next')} className="p-2 rounded-md bg-white border border-slate-200 shadow-sm hover:bg-slate-50 transition-colors">&gt;</button>
                    </div>
                ) : null}
              </div>
              {renderView()}
            </>
          ) : (
            renderView() // This will render the "pending" or loading message
          )}
        </div>
      </main>
      
      {workerToDelete && (
        <ConfirmationModal
            isOpen={!!workerToDelete}
            onClose={cancelDeleteWorker}
            onConfirm={confirmDeleteWorker}
            title={`Eliminar a ${workerToDelete.name}`}
            message={`Esta acción es irreversible. Todos los servicios asignados a ${workerToDelete.name} serán desasignados y su disponibilidad eliminada. Para confirmar, escribe el nombre del trabajador.`}
            confirmationText={workerToDelete.name}
        />
      )}

      {serviceToDelete && (
        <ConfirmationModal
            isOpen={!!serviceToDelete}
            onClose={cancelDeleteService}
            onConfirm={confirmDeleteService}
            title={`Eliminar servicio de ${serviceToDelete.clientName}`}
            message={`Estás a punto de eliminar este servicio de forma permanente. Para confirmar, escribe "eliminar".`}
            confirmationText="eliminar"
        />
      )}

      {serviceToCancel && (
        <CancellationModal
            isOpen={!!serviceToCancel}
            onClose={cancelCancelService}
            onConfirm={confirmCancelService}
            service={serviceToCancel}
            markForClientRefund={(serviceId: string) => {
              const service = services.find(s => s.id === serviceId);
              if (service) updateService({ ...service, clientRefundNeeded: true });
            }}
        />
      )}
    </div>
  );
};

export default App;
