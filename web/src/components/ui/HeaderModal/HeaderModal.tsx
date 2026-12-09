import IModal from '../../../types/Modal';
import Modal from '../Modal/Modal';

interface Props extends IModal {
    title: string;
}

export default function HeaderModal({ open, onClose, title, children }: Props) {
    return (
        <Modal open={open} onClose={onClose}>
            <Modal.Header>
                <Modal.Title>{title}</Modal.Title>
                <Modal.CloseButton />
            </Modal.Header>

            <Modal.Body>{children}</Modal.Body>
        </Modal>
    );
}
