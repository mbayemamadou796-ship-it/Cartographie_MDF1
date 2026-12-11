import React from 'react';
import { FormulaireMemberView } from '../components/FormulaireMemberView';

interface AppFormulaireProps {
  onSwitchToBureau?: () => void;
  logoUrl?: string;
  appName?: string;
  associationName?: string;
  tagline?: string;
}

export const AppFormulaire: React.FC<AppFormulaireProps> = ({
  onSwitchToBureau,
  logoUrl,
  appName,
  associationName,
  tagline
}) => {
  return (
    <FormulaireMemberView
      onSwitchToBureau={onSwitchToBureau}
      logoUrl={logoUrl}
      appName={appName}
      associationName={associationName}
      tagline={tagline}
    />
  );
};

export default AppFormulaire;
