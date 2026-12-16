import { Router } from 'express';
import SetController from '../controllers/sets.controller.js';
import QuestionsController from '../controllers/questions.controller.js';
import isLogged, { optionalAuth } from '../middlewares/isLogged.js';

/**
 * @swagger
 * /sets/import:
 *   post:
 *     summary: Importa um set com suas questões
 *     tags: [Sets]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/SetImport' }
 *     responses:
 *       201: { description: Set importado com sucesso. }
 *       400: { description: Payload ou questão inválidos. }
 *       401: { description: Autenticação obrigatória. }
 * /sets:
 *   post:
 *     summary: Cria um set vazio
 *     tags: [Sets]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/SetInput' }
 *     responses:
 *       201: { description: Set criado com código único. }
 *       400: { description: Dados inválidos. }
 *       401: { description: Autenticação obrigatória. }
 *   get:
 *     summary: Lista sets públicos
 *     tags: [Sets]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string, maxLength: 100 }
 *     responses:
 *       200:
 *         description: Sets públicos correspondentes à busca.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SetListResponse' }
 *       400: { description: Query inválida. }
 * /sets/me:
 *   get:
 *     summary: Lista os sets do usuário autenticado
 *     tags: [Sets]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema: { type: string, maxLength: 100 }
 *     responses:
 *       200: { description: Sets pertencentes ao usuário. }
 *       401: { description: Autenticação obrigatória. }
 * /sets/{code}:
 *   get:
 *     summary: Consulta um set público ou oculto; privados apenas pelo proprietário
 *     tags: [Sets]
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema: { type: string, pattern: '^[A-Za-z0-9_-]{8}$' }
 *     security: [{ bearerAuth: [] }, {}]
 *     responses:
 *       200:
 *         description: Dados do set.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SetDetailResponse' }
 *       404: { description: Set não encontrado ou privado para outro usuário. }
 *   put:
 *     summary: Atualiza nome e visibilidade do set
 *     tags: [Sets]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/SetInput' }
 *     responses:
 *       200: { description: Set atualizado. }
 *       400: { description: Dados inválidos. }
 *       401: { description: Autenticação obrigatória. }
 *       403: { description: O usuário não é proprietário do set. }
 *       404: { description: Set não encontrado. }
 *   delete:
 *     summary: Exclui o set e suas questões
 *     tags: [Sets]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       204: { description: Set e questões excluídos. }
 *       401: { description: Autenticação obrigatória. }
 *       403: { description: O usuário não é proprietário do set. }
 *       404: { description: Set não encontrado. }
 * /sets/{code}/export:
 *   get:
 *     summary: Exporta um set e suas questões como JSON
 *     tags: [Sets]
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema: { type: string, pattern: '^[A-Za-z0-9_-]{8}$' }
 *     security: [{ bearerAuth: [] }, {}]
 *     responses:
 *       200: { description: Arquivo JSON portátil do set. }
 *       404: { description: Set não encontrado ou privado para outro usuário. }
 * /sets/{code}/questions:
 *   get:
 *     summary: Lista as questões de um set acessível
 *     tags: [Questões]
 *     security: [{ bearerAuth: [] }, {}]
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Questões do set.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/QuestionsResponse' }
 *       404: { description: Set não encontrado ou privado para outro usuário. }
 *   post:
 *     summary: Adiciona uma questão ao set
 *     tags: [Questões]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/QuestionInput' }
 *     responses:
 *       201:
 *         description: Questão criada.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/QuestionResponse' }
 *       400: { description: Dados ou índice de resposta inválidos. }
 *       401: { description: Autenticação obrigatória. }
 *       403: { description: O usuário não é proprietário do set. }
 * /sets/{code}/questions/{id}:
 *   put:
 *     summary: Atualiza uma questão do set
 *     tags: [Questões]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/QuestionInput' }
 *     responses:
 *       200:
 *         description: Questão atualizada.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/QuestionResponse' }
 *       400: { description: Dados ou índice de resposta inválidos. }
 *       401: { description: Autenticação obrigatória. }
 *       403: { description: O usuário não é proprietário do set. }
 *       404: { description: Set ou questão não encontrado. }
 *   delete:
 *     summary: Remove uma questão do set
 *     tags: [Questões]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204: { description: Questão removida. }
 *       401: { description: Autenticação obrigatória. }
 *       403: { description: O usuário não é proprietário do set. }
 *       404: { description: Set ou questão não encontrado. }
 */
const setsRouter = Router();
const setController = new SetController();
const questionsController = new QuestionsController();

setsRouter.post('/import', isLogged, setController.import.bind(setController));
setsRouter.post('/', isLogged, setController.create.bind(setController));
setsRouter.get('/', setController.list.bind(setController));
setsRouter.get('/me', isLogged, setController.listOwned.bind(setController));
setsRouter.get('/:code/export', optionalAuth, setController.export.bind(setController));
setsRouter.get(
    '/:code/questions',
    optionalAuth,
    questionsController.list.bind(questionsController)
);
setsRouter.post('/:code/questions', isLogged, questionsController.create.bind(questionsController));
setsRouter.put(
    '/:code/questions/:id',
    isLogged,
    questionsController.update.bind(questionsController)
);
setsRouter.delete(
    '/:code/questions/:id',
    isLogged,
    questionsController.delete.bind(questionsController)
);
setsRouter.get('/:code', optionalAuth, setController.get.bind(setController));
setsRouter.put('/:code', isLogged, setController.update.bind(setController));
setsRouter.delete('/:code', isLogged, setController.delete.bind(setController));

export default setsRouter;
