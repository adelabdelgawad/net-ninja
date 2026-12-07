import type { Line, LineCreate, LineUpdate } from '~/types';

export const ISP_OPTIONS = ['WE', 'Vodafone', 'Orange', 'Etisalat'] as const;

export const emptyLineForm: LineCreate = {
  lineNumber: '',
  name: '',
  description: '',
  isp: ISP_OPTIONS[0],
  ipAddress: '',
  gatewayIp: '',
  portalUsername: '',
  portalPassword: '',
};

/** Form values for editing an existing line. */
export const toLineForm = (line: Line): LineCreate => ({
  lineNumber: line.lineNumber,
  name: line.name,
  description: line.description ?? '',
  isp: line.isp ?? '',
  ipAddress: line.ipAddress ?? '',
  gatewayIp: line.gatewayIp ?? '',
  portalUsername: line.portalUsername ?? '',
  portalPassword: line.portalPassword ?? '',
});

/** Update payload: empty credentials are left out so the backend keeps the stored ones. */
export const toLineUpdate = (form: LineCreate): LineUpdate => {
  const data: LineUpdate = { ...form };
  if (!data.portalUsername) delete data.portalUsername;
  if (!data.portalPassword) delete data.portalPassword;
  return data;
};
