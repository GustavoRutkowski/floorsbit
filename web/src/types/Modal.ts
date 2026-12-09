export default interface Modal {
    open: boolean;
    onClose: () => void;
    children: React.ReactNode;
}
