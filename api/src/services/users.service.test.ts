import { beforeEach, describe, expect, it } from '@jest/globals';
import { compare, hash } from 'bcrypt';
import { mock, mockReset } from 'jest-mock-extended';
import UserRepository from '../repositories/users.repository.js';
import UserService from './users.service.js';
import Token from '../utils/Token.js';

process.env.JWT_SECRET = 'test-only-floorsbit-secret';

const userRepository = mock<UserRepository>();
const userService = new UserService(userRepository);
const publicUser = {
    id: 'user-id',
    username: 'joao_silva',
    email: 'joao@example.com'
};

describe('UserService', () => {
    beforeEach(() => {
        mockReset(userRepository);
    });

    it('normalizes registration values and stores a password hash', async () => {
        userRepository.findByUsernameOrEmail.mockResolvedValue(null);
        userRepository.create.mockResolvedValue(publicUser);

        await expect(
            userService.register({
                username: ' joao_silva ',
                email: ' JOAO@EXAMPLE.COM ',
                password: 'StrongPass123!'
            })
        ).resolves.toEqual(publicUser);

        const [createdUser] = userRepository.create.mock.calls[0];
        expect(createdUser).toMatchObject({
            username: 'joao_silva',
            email: 'joao@example.com'
        });
        await expect(compare('StrongPass123!', createdUser.passwordHash)).resolves.toBe(true);
    });

    it('rejects duplicate usernames or emails', async () => {
        userRepository.findByUsernameOrEmail.mockResolvedValue({
            ...publicUser,
            passwordHash: 'stored-hash'
        });

        await expect(
            userService.register({
                username: publicUser.username,
                email: publicUser.email,
                password: 'StrongPass123!'
            })
        ).rejects.toThrow('Username or email is already in use.');
        expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('authenticates using the repository and returns a user token', async () => {
        const passwordHash = await hash('StrongPass123!', 4);
        userRepository.findByUsernameOrEmail.mockResolvedValue({
            ...publicUser,
            passwordHash
        });

        const result = await userService.login({
            username: publicUser.username,
            password: 'StrongPass123!'
        });

        expect(Token.verify(result.token).sub).toBe(publicUser.id);
        expect(result.user).toEqual(publicUser);
    });

    it('returns the authenticated user through the repository', async () => {
        userRepository.findById.mockResolvedValue(publicUser);

        await expect(userService.getCurrentUser(publicUser.id)).resolves.toEqual(publicUser);
        expect(userRepository.findById).toHaveBeenCalledWith(publicUser.id);
    });
});
