import LoginForm from '../../components/features/auth/LoginForm/LoginForm';
import FormHeader from '../../components/common/FormHeader/FormHeader';
import styles from './Login.module.scss';

export default function Login() {
    return (
        <div className={styles.container}>
            <FormHeader />
            <LoginForm />
        </div>
    );
}
