export interface Guest {
  id: string;
  organization: string;
  guestName: string;
  guestSurname: string;
  email: string;
  company: string;
  qrCode: string;
  arrivalConfirmation: 'YES' | 'NO' | '';
  checkInGuest: boolean;
  checkInTime?: string;
  giftReceived: boolean;
  giftReceivedTime?: string;
}