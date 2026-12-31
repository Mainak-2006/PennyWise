import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

type BackupRestoreContextValue = {
  dataEpoch: number;
  bumpDataEpoch: () => void;
};

const BackupRestoreContext = createContext<BackupRestoreContextValue | null>(null);

export function BackupRestoreProvider({ children }: PropsWithChildren) {
  const [dataEpoch, setDataEpoch] = useState(0);

  const bumpDataEpoch = useCallback(() => {
    setDataEpoch((value) => value + 1);
  }, []);

  const value = useMemo(() => ({ dataEpoch, bumpDataEpoch }), [dataEpoch, bumpDataEpoch]);

  return <BackupRestoreContext.Provider value={value}>{children}</BackupRestoreContext.Provider>;
}

export function useBackupRestore(): BackupRestoreContextValue {
  const context = useContext(BackupRestoreContext);
  if (!context) {
    throw new Error('useBackupRestore must be used within BackupRestoreProvider');
  }
  return context;
}
