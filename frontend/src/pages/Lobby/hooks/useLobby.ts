import { useState } from 'react';
import { useNavigate } from 'react-router';

import { getPlayerName, savePlayerName } from '@/storage/playerName';

const MAX_NAME_LENGTH = 16;

export function useLobby() {
  const navigate = useNavigate();
  const [name, setName] = useState(getPlayerName);

  const changeName = (value: string) => setName(value.slice(0, MAX_NAME_LENGTH));

  const startTraining = () => {
    savePlayerName(name.trim());
    navigate('/training');
  };

  return { name, changeName, startTraining, maxNameLength: MAX_NAME_LENGTH };
}
