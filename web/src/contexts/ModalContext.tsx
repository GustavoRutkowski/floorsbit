import { createContext } from 'react';

interface IModalContext {
    onClose: () => void;
}

const ModalContext = createContext<IModalContext | null>(null);
export default ModalContext;
