import React from 'react';
import * as ProgressPrimitive from '@radix-ui/react-progress';

import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

const Progress = React.forwardRef(({ className, value, ...props }, ref) => (
  <ProgressPrimitive.Root
    ref={ref}
    className={cn(
      'relative h-2 w-full overflow-hidden rounded-full bg-slate-200',
      className
    )}
    {...props}
  >
    <motion.div
      className="h-full w-full flex-1 bg-gradient-to-r from-[#d4aa7d] to-[#b98c5a] transition-all"
      animate={{ width: `${value || 0}%` }}
      transition={{ duration: 0.5, ease: "easeInOut" }}
    />
  </ProgressPrimitive.Root>
));
Progress.displayName = ProgressPrimitive.Root.displayName;

export { Progress };