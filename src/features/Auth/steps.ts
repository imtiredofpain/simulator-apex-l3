import type { LoadStep } from './types';

const STEPS: LoadStep[] = [
  {
    key: 'profile',
    title: 'Загрузка профиля',
    description: 'Получаем данные учётной записи',
    status: 'pending',
  },
];

export default STEPS;
