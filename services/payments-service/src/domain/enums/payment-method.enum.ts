export enum PaymentMethod {
  ORANGE_MONEY = 'orange_money',
  MTN_MOMO = 'mtn_momo'
}

export const PHONE_PREFIXES = {
  [PaymentMethod.ORANGE_MONEY]: ['655', '656', '657', '658', '659'],
  [PaymentMethod.MTN_MOMO]: ['650', '651', '652', '653', '654', '670', '671', '672', '673', '674', '675', '676', '677', '678', '679']
} as const;