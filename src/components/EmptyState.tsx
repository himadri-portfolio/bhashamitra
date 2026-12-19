import React from 'react';
import { Text, makeStyles, tokens } from '@fluentui/react-components';
import { CheckmarkCircle48Regular } from '@fluentui/react-icons';

const useStyles = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '48px 24px',
    textAlign: 'center',
    animation: 'slideUpFadeIn 0.5s ease forwards',
  },
  icon: {
    fontSize: '64px',
    color: tokens.colorPaletteGreenForeground1,
    marginBottom: '16px',
    filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.1))',
  },
  title: {
    fontWeight: 'bold',
    marginBottom: '8px',
    color: tokens.colorNeutralForeground1,
  },
  subtitle: {
    color: tokens.colorNeutralForeground3,
    maxWidth: '240px',
  }
});

interface EmptyStateProps {
  title?: string;
  message?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ 
  title = 'সবই ঠিক আছে!', 
  message = 'আপনার লেখায় কোনো ভুল পাওয়া যায়নি। আপনি চমৎকার লিখেছেন!' 
}) => {
  const styles = useStyles();

  return (
    <div className={styles.container}>
      <div className={styles.icon}>
        <CheckmarkCircle48Regular />
      </div>
      <Text size={500} className={styles.title}>{title}</Text>
      <Text size={200} className={styles.subtitle}>{message}</Text>
    </div>
  );
};
