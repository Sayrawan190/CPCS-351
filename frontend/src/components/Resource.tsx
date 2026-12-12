import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useAppearance } from '../app/appearance-context';
import { ApiError } from '../types/errors';
import { ErrorState, LoadingState } from './feedback';
import { Card } from './surfaces';

type State<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; connection: boolean };

export function Resource<T>({
  load,
  children,
}: {
  load: () => Promise<T>;
  children: (data: T) => ReactNode;
}) {
  const { language } = useAppearance();
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<State<T>>({ status: 'loading' });
  useEffect(() => {
    let active = true;
    void load().then(
      (data) => {
        if (active) setState({ status: 'ready', data });
      },
      (error: unknown) => {
        if (active)
          setState({
            status: 'error',
            connection: error instanceof ApiError && error.kind === 'network',
          });
      },
    );
    return () => {
      active = false;
    };
  }, [load, revision]);
  if (state.status === 'loading')
    return (
      <Card>
        <LoadingState />
      </Card>
    );
  if (state.status === 'error')
    return (
      <ErrorState
        onRetry={() => {
          setState({ status: 'loading' });
          setRevision((value) => value + 1);
        }}
      >
        {state.connection
          ? language === 'ar'
            ? 'تعذّر الاتصال بخادم PredictAI.'
            : 'Could not connect to the PredictAI API.'
          : language === 'ar'
            ? 'البيانات المطلوبة غير متاحة أو غير مكتملة.'
            : 'The requested data is unavailable or incomplete.'}
      </ErrorState>
    );
  return children(state.data);
}
