import RegisterForm from '../../components/features/auth/RegisterForm/RegisterForm';
import FormHeader from '../../components/common/FormHeader/FormHeader';
import styles from './Register.module.scss';

export default function Register() {
    return (
        <div className={styles.container}>
            <FormHeader />
            <RegisterForm />
        </div>
    );
}
