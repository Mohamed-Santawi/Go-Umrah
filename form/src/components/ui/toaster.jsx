import {
Toast,
ToastClose,
ToastDescription,
ToastProvider,
ToastTitle,
ToastViewport,
} from '@/components/ui/toast';
import { useToast } from '@/components/ui/use-toast';
import React from 'react';

export function Toaster() {
const { toasts } = useToast();

return (
<ToastProvider>
{toasts.map(({ id, title, description, action, ...props }) => {
return (
<Toast key={id} {...props} className="bg-green-50 border-green-200 text-green-800">
<div className="grid gap-1">
{title && <ToastTitle className="text-green-800 font-bold text-lg">{title}</ToastTitle>}
{description && (
<ToastDescription className="text-green-700 whitespace-pre-line">{description}</ToastDescription>
)}
</div>
{action}
<ToastClose className="text-green-600 hover:text-green-800" />
</Toast>
);
})}
<ToastViewport />
</ToastProvider>
);
}
