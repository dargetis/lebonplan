import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { CustomUserWorld } from '../support/CustomUserWorld';

const chai = require('chai');
const { expect } = chai;

let sharedConversationId: string;