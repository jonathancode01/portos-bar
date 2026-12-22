import { UserService } from './user.service.js';

// o Express 5 encaminha erros de funções async para o errorHandler
export class UserController {
    constructor(){
        this.userService = new UserService();
    }

    list = async (req, res) => {
        const users = await this.userService.listUsers();
        return res.json(users);
    };

    create = async (req, res) => {
        const user = await this.userService.createUser(req.body);
        return res.status(201).json(user);
    };

    update = async (req, res) => {
        const user = await this.userService.updateUser(req.params.id, req.body);
        return res.json(user);
    };

    delete = async (req, res) => {
        await this.userService.deleteUser(req.params.id);
        return res.status(204).send();
    }
}
