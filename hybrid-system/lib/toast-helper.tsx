import { toast } from 'sonner';
import { Alert, AlertIcon, AlertTitle, AlertContent, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, XCircle, AlertTriangle, Info } from 'lucide-react';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ShowToastOptions {
  title: string;
  description?: string;
  duration?: number;
  position?: 'top-center' | 'top-right' | 'bottom-right' | 'bottom-center' | 'bottom-left' | 'top-left';
}

const iconMap = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const variantMap = {
  success: 'success' as const,
  error: 'destructive' as const,
  warning: 'warning' as const,
  info: 'info' as const,
};

export const showToast = (type: ToastType, options: ShowToastOptions) => {
  const Icon = iconMap[type];
  const variant = variantMap[type];
  const iconType: 'success' | 'destructive' | 'warning' | 'info' = type === 'error' ? 'destructive' : type;

  return toast.custom(
    () => (
      <Alert variant="mono" icon={iconType} appearance="solid" size="md">
        <AlertIcon>
          <Icon />
        </AlertIcon>
        <AlertContent>
          <AlertTitle>{options.title}</AlertTitle>
          {options.description && <AlertDescription>{options.description}</AlertDescription>}
        </AlertContent>
      </Alert>
    ),
    {
      position: options.position || 'top-center',
      duration: options.duration || 5000,
    }
  );
};

// Helper functions for specific toast types
export const showSuccessToast = (title: string, description?: string) => 
  showToast('success', { title, description });

export const showErrorToast = (title: string, description?: string) => 
  showToast('error', { title, description });

export const showWarningToast = (title: string, description?: string) => 
  showToast('warning', { title, description });

export const showInfoToast = (title: string, description?: string) => 
  showToast('info', { title, description });
