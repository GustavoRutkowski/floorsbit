import { compare, hash } from 'bcrypt';
import type { NewUser } from '../../../common/users/users.model.js';
import UserRepository from '../repositories/users.repository.js';
import ApiError from '../utils/ApiError.js';
import Token from '../utils/Token.js';

const SALT_ROUNDS = 12;
const INVALID_CREDENTIALS = new ApiError('Invalid username/email or password.', 401);

type RegisterInput = Omit<NewUser, 'passwordHash'> & { password: string };
type LoginInput = { username: string; password: string } | { email: string; password: string };

function isUniqueConstraintError(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}

export default class UserService {
    constructor(private readonly userRepository: UserRepository = new UserRepository()) {}

    async register(data: RegisterInput) {
        const username = data.username.trim();
        const email = data.email.trim().toLowerCase();
        const existingUser = await this.userRepository.findByUsernameOrEmail(username, email);

        if (existingUser) {
            throw new ApiError('Username or email is already in use.', 409);
        }

        const passwordHash = await hash(data.password, SALT_ROUNDS);
        const userData: NewUser = { username, email, passwordHash };

        try {
            return await this.userRepository.create(userData);
        } catch (error) {
            if (isUniqueConstraintError(error)) {
                throw new ApiError('Username or email is already in use.', 409);
            }
            throw error;
        }
    }

    async login(data: LoginInput) {
        const identifier = 'username' in data ? data.username : data.email;
        const user = await this.userRepository.findByUsernameOrEmail(
            identifier,
            identifier.toLowerCase()
        );

        if (!user || !(await compare(data.password, user.passwordHash))) {
            throw INVALID_CREDENTIALS;
        }

        return {
            token: Token.encode(user.id),
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        };
    }

    async getCurrentUser(id: string) {
        const user = await this.userRepository.findById(id);
        if (!user) throw new ApiError('User not found.', 404);
        return user;
    }
}
