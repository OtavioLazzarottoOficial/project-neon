import { FoodGroup } from '@/modules/nutrition/domain/enterprise/entities/food-group';
import { FoodData } from '@/modules/nutrition/domain/enterprise/entities/food';

/**
 * Lista inicial de alimentos, criada no primeiro acesso de cada usuário (que pode editar e apagar).
 * Valores por 100 g da Tabela Brasileira de Composição de Alimentos (TACO, NEPA/UNICAMP), arredondados
 * para uma casa; "traços" contam como 0. Leite fluido ficou de fora: a TACO não traz os valores dele.
 */
export const DEFAULT_FOODS: Omit<FoodData, 'serving'>[] = [
  { name: 'Arroz integral cozido', group: FoodGroup.CARBS, calories: 123.5, protein: 2.6, carbs: 25.8, fat: 1.0 }, // TACO 1: Arroz, integral, cozido
  { name: 'Arroz branco cozido', group: FoodGroup.CARBS, calories: 128.3, protein: 2.5, carbs: 28.1, fat: 0.2 }, // TACO 3: Arroz, tipo 1, cozido
  { name: 'Feijão carioca cozido', group: FoodGroup.LEGUMES, calories: 76.4, protein: 4.8, carbs: 13.6, fat: 0.5 }, // TACO 561: Feijão, carioca, cozido
  { name: 'Feijão preto cozido', group: FoodGroup.LEGUMES, calories: 77.0, protein: 4.5, carbs: 14.0, fat: 0.5 }, // TACO 567: Feijão, preto, cozido
  { name: 'Lentilha cozida', group: FoodGroup.LEGUMES, calories: 92.6, protein: 6.3, carbs: 16.3, fat: 0.5 }, // TACO 577: Lentilha, cozida
  { name: 'Macarrão (cru)', group: FoodGroup.CARBS, calories: 371.1, protein: 10.0, carbs: 77.9, fat: 1.3 }, // TACO 40: Macarrão, trigo, cru
  { name: 'Pão francês', group: FoodGroup.CARBS, calories: 299.8, protein: 8.0, carbs: 58.6, fat: 3.1 }, // TACO 53: Pão, trigo, francês
  { name: 'Pão de forma integral', group: FoodGroup.CARBS, calories: 253.2, protein: 9.4, carbs: 49.9, fat: 3.7 }, // TACO 52: Pão, trigo, forma, integral
  { name: 'Pão de queijo', group: FoodGroup.CARBS, calories: 363.1, protein: 5.1, carbs: 34.2, fat: 24.6 }, // TACO 140: Pão, de queijo, assado
  { name: 'Cuscuz de milho', group: FoodGroup.CARBS, calories: 113.5, protein: 2.2, carbs: 25.3, fat: 0.7 }, // TACO 533: Cuscuz, de milho, cozido com sal
  { name: 'Tapioca com manteiga', group: FoodGroup.CARBS, calories: 347.8, protein: 0.1, carbs: 63.6, fat: 10.9 }, // TACO 551: Tapioca, com manteiga
  { name: 'Farinha de mandioca torrada', group: FoodGroup.CARBS, calories: 365.3, protein: 1.2, carbs: 89.2, fat: 0.3 }, // TACO 122: Farinha, de mandioca, torrada
  { name: 'Batata cozida', group: FoodGroup.CARBS, calories: 51.6, protein: 1.2, carbs: 11.9, fat: 0.0 }, // TACO 91: Batata, inglesa, cozida
  { name: 'Batata-doce cozida', group: FoodGroup.CARBS, calories: 76.8, protein: 0.6, carbs: 18.4, fat: 0.1 }, // TACO 88: Batata, doce, cozida
  { name: 'Mandioca cozida', group: FoodGroup.CARBS, calories: 125.4, protein: 0.6, carbs: 30.1, fat: 0.3 }, // TACO 129: Mandioca, cozida
  { name: 'Aveia em flocos', group: FoodGroup.CARBS, calories: 393.8, protein: 13.9, carbs: 66.6, fat: 8.5 }, // TACO 7: Aveia, flocos, crua
  { name: 'Milho verde em conserva', group: FoodGroup.CARBS, calories: 97.6, protein: 3.2, carbs: 17.1, fat: 2.4 }, // TACO 45: Milho, verde, enlatado, drenado
  { name: 'Pipoca', group: FoodGroup.CARBS, calories: 448.3, protein: 9.9, carbs: 70.3, fat: 15.9 }, // TACO 61: Pipoca, com óleo de soja, sem sal
  { name: 'Biscoito cream cracker', group: FoodGroup.CARBS, calories: 431.7, protein: 10.1, carbs: 68.7, fat: 14.4 }, // TACO 13: Biscoito, salgado, cream cracker
  { name: 'Ovo cozido', group: FoodGroup.PROTEIN, calories: 145.7, protein: 13.3, carbs: 0.6, fat: 9.5 }, // TACO 488: Ovo, de galinha, inteiro, cozido/10minutos
  { name: 'Ovo frito', group: FoodGroup.PROTEIN, calories: 240.2, protein: 15.6, carbs: 1.2, fat: 18.6 }, // TACO 490: Ovo, de galinha, inteiro, frito
  { name: 'Clara de ovo cozida', group: FoodGroup.PROTEIN, calories: 59.4, protein: 13.4, carbs: 0.0, fat: 0.1 }, // TACO 486: Ovo, de galinha, clara, cozida/10minutos
  { name: 'Peito de frango grelhado', group: FoodGroup.PROTEIN, calories: 159.2, protein: 32.0, carbs: 0.0, fat: 2.5 }, // TACO 410: Frango, peito, sem pele, grelhado
  { name: 'Coxa de frango sem pele cozida', group: FoodGroup.PROTEIN, calories: 167.4, protein: 26.9, carbs: 0.0, fat: 5.8 }, // TACO 398: Frango, coxa, sem pele, cozida
  { name: 'Patinho grelhado', group: FoodGroup.PROTEIN, calories: 219.3, protein: 35.9, carbs: 0.0, fat: 7.3 }, // TACO 377: Carne, bovina, patinho, sem gordura, grelhado
  { name: 'Alcatra grelhada', group: FoodGroup.PROTEIN, calories: 241.4, protein: 31.9, carbs: 0.0, fat: 11.6 }, // TACO 370: Carne, bovina, miolo de alcatra, sem gordura, grelhado
  { name: 'Contrafilé grelhado', group: FoodGroup.PROTEIN, calories: 193.7, protein: 35.9, carbs: 0.0, fat: 4.5 }, // TACO 346: Carne, bovina, contra-filé, sem gordura, grelhado
  { name: 'Carne moída (acém) cozida', group: FoodGroup.PROTEIN, calories: 212.4, protein: 26.7, carbs: 0.0, fat: 10.9 }, // TACO 326: Carne, bovina, acém, moído, cozido
  { name: 'Lombo de porco assado', group: FoodGroup.PROTEIN, calories: 210.2, protein: 35.7, carbs: 0.0, fat: 6.4 }, // TACO 432: Porco, lombo, assado
  { name: 'Salmão grelhado', group: FoodGroup.PROTEIN, calories: 242.7, protein: 26.1, carbs: 0.0, fat: 14.5 }, // TACO 317: Salmão, sem pele, fresco, grelhado
  { name: 'Atum em óleo', group: FoodGroup.PROTEIN, calories: 165.9, protein: 26.2, carbs: 0.0, fat: 6.0 }, // TACO 277: Atum, conserva em óleo
  { name: 'Sardinha em óleo', group: FoodGroup.PROTEIN, calories: 285.0, protein: 15.9, carbs: 0.0, fat: 24.0 }, // TACO 319: Sardinha, conserva em óleo
  { name: 'Presunto', group: FoodGroup.PROTEIN, calories: 93.7, protein: 14.3, carbs: 2.1, fat: 2.7 }, // TACO 439: Presunto, sem capa de gordura
  { name: 'Mortadela', group: FoodGroup.PROTEIN, calories: 268.8, protein: 12.0, carbs: 5.8, fat: 21.6 }, // TACO 424: Mortadela
  { name: 'Tofu', group: FoodGroup.PROTEIN, calories: 64.5, protein: 6.6, carbs: 2.1, fat: 4.0 }, // TACO 584: Soja, queijo (tofu)
  { name: 'Iogurte natural', group: FoodGroup.DAIRY, calories: 51.5, protein: 4.1, carbs: 1.9, fat: 3.0 }, // TACO 448: Iogurte, natural
  { name: 'Iogurte natural desnatado', group: FoodGroup.DAIRY, calories: 41.5, protein: 3.8, carbs: 5.8, fat: 0.3 }, // TACO 449: Iogurte, natural, desnatado
  { name: 'Queijo minas frescal', group: FoodGroup.DAIRY, calories: 264.3, protein: 17.4, carbs: 3.2, fat: 20.2 }, // TACO 461: Queijo, minas, frescal
  { name: 'Queijo muçarela', group: FoodGroup.DAIRY, calories: 329.9, protein: 22.6, carbs: 3.0, fat: 25.2 }, // TACO 463: Queijo, mozarela
  { name: 'Queijo prato', group: FoodGroup.DAIRY, calories: 359.9, protein: 22.7, carbs: 1.9, fat: 29.1 }, // TACO 467: Queijo, prato
  { name: 'Requeijão cremoso', group: FoodGroup.DAIRY, calories: 256.6, protein: 9.6, carbs: 2.4, fat: 23.4 }, // TACO 468: Queijo, requeijão, cremoso
  { name: 'Ricota', group: FoodGroup.DAIRY, calories: 139.7, protein: 12.6, carbs: 3.8, fat: 8.1 }, // TACO 469: Queijo, ricota
  { name: 'Manteiga', group: FoodGroup.FATS, calories: 726.0, protein: 0.4, carbs: 0.1, fat: 82.4 }, // TACO 261: Manteiga, com sal
  { name: 'Margarina', group: FoodGroup.FATS, calories: 596.1, protein: 0.0, carbs: 0.0, fat: 67.4 }, // TACO 263: Margarina, com óleo hidrogenado, com sal (65% de lipídeos)
  { name: 'Azeite de oliva', group: FoodGroup.FATS, calories: 884.0, protein: 0.0, carbs: 0.0, fat: 100.0 }, // TACO 260: Azeite, de oliva, extra virgem
  { name: 'Óleo de soja', group: FoodGroup.FATS, calories: 884.0, protein: 0.0, carbs: 0.0, fat: 100.0 }, // TACO 272: Óleo, de soja
  { name: 'Amendoim torrado', group: FoodGroup.FATS, calories: 605.8, protein: 22.5, carbs: 18.7, fat: 54.0 }, // TACO 558: Amendoim, torrado, salgado
  { name: 'Castanha-do-pará', group: FoodGroup.FATS, calories: 643.0, protein: 14.5, carbs: 15.1, fat: 63.5 }, // TACO 589: Castanha-do-Brasil, crua
  { name: 'Castanha de caju', group: FoodGroup.FATS, calories: 570.2, protein: 18.5, carbs: 29.1, fat: 46.3 }, // TACO 588: Castanha-de-caju, torrada, salgada
  { name: 'Banana prata', group: FoodGroup.FRUITS, calories: 98.2, protein: 1.3, carbs: 26.0, fat: 0.1 }, // TACO 182: Banana, prata, crua
  { name: 'Banana nanica', group: FoodGroup.FRUITS, calories: 91.5, protein: 1.4, carbs: 23.8, fat: 0.1 }, // TACO 179: Banana, nanica, crua
  { name: 'Maçã', group: FoodGroup.FRUITS, calories: 55.5, protein: 0.3, carbs: 15.2, fat: 0.0 }, // TACO 222: Maçã, Fuji, com casca, crua
  { name: 'Mamão papaia', group: FoodGroup.FRUITS, calories: 40.2, protein: 0.5, carbs: 10.4, fat: 0.1 }, // TACO 226: Mamão, Papaia, cru
  { name: 'Laranja', group: FoodGroup.FRUITS, calories: 36.8, protein: 1.0, carbs: 8.9, fat: 0.1 }, // TACO 214: Laranja, pêra, crua
  { name: 'Manga', group: FoodGroup.FRUITS, calories: 50.7, protein: 0.9, carbs: 12.8, fat: 0.2 }, // TACO 231: Manga, Tommy Atkins, crua
  { name: 'Abacate', group: FoodGroup.FRUITS, calories: 96.2, protein: 1.2, carbs: 6.0, fat: 8.4 }, // TACO 163: Abacate, cru
  { name: 'Melancia', group: FoodGroup.FRUITS, calories: 32.6, protein: 0.9, carbs: 8.1, fat: 0.0 }, // TACO 235: Melancia, crua
  { name: 'Melão', group: FoodGroup.FRUITS, calories: 29.4, protein: 0.7, carbs: 7.5, fat: 0.0 }, // TACO 236: Melão, cru
  { name: 'Morango', group: FoodGroup.FRUITS, calories: 30.1, protein: 0.9, carbs: 6.8, fat: 0.3 }, // TACO 239: Morango, cru
  { name: 'Uva', group: FoodGroup.FRUITS, calories: 52.9, protein: 0.7, carbs: 13.6, fat: 0.2 }, // TACO 256: Uva, Itália, crua
  { name: 'Abacaxi', group: FoodGroup.FRUITS, calories: 48.3, protein: 0.9, carbs: 12.3, fat: 0.1 }, // TACO 164: Abacaxi, cru
  { name: 'Goiaba', group: FoodGroup.FRUITS, calories: 54.2, protein: 1.1, carbs: 13.0, fat: 0.4 }, // TACO 200: Goiaba, vermelha, com casca, crua
  { name: 'Alface', group: FoodGroup.VEGETABLES, calories: 10.7, protein: 1.3, carbs: 1.7, fat: 0.2 }, // TACO 78: Alface, crespa, crua
  { name: 'Tomate', group: FoodGroup.VEGETABLES, calories: 15.3, protein: 1.1, carbs: 3.1, fat: 0.2 }, // TACO 157: Tomate, com semente, cru
  { name: 'Cenoura crua', group: FoodGroup.VEGETABLES, calories: 34.1, protein: 1.3, carbs: 7.7, fat: 0.2 }, // TACO 110: Cenoura, crua
  { name: 'Cenoura cozida', group: FoodGroup.VEGETABLES, calories: 29.9, protein: 0.8, carbs: 6.7, fat: 0.2 }, // TACO 109: Cenoura, cozida
  { name: 'Brócolis cozido', group: FoodGroup.VEGETABLES, calories: 24.6, protein: 2.1, carbs: 4.4, fat: 0.5 }, // TACO 100: Brócolis, cozido
  { name: 'Abobrinha cozida', group: FoodGroup.VEGETABLES, calories: 15.0, protein: 1.1, carbs: 3.0, fat: 0.2 }, // TACO 70: Abobrinha, italiana, cozida
  { name: 'Pepino', group: FoodGroup.VEGETABLES, calories: 9.5, protein: 0.9, carbs: 2.0, fat: 0.0 }, // TACO 142: Pepino, cru
  { name: 'Cebola', group: FoodGroup.VEGETABLES, calories: 39.4, protein: 1.7, carbs: 8.9, fat: 0.1 }, // TACO 107: Cebola, crua
  { name: 'Beterraba crua', group: FoodGroup.VEGETABLES, calories: 48.8, protein: 1.9, carbs: 11.1, fat: 0.1 }, // TACO 98: Beterraba, crua
  { name: 'Chuchu cozido', group: FoodGroup.VEGETABLES, calories: 18.5, protein: 0.4, carbs: 4.8, fat: 0.0 }, // TACO 112: Chuchu, cozido
  { name: 'Couve refogada', group: FoodGroup.VEGETABLES, calories: 90.3, protein: 1.7, carbs: 8.7, fat: 6.6 }, // TACO 116: Couve, manteiga, refogada
  { name: 'Açúcar', group: FoodGroup.SWEETS, calories: 386.6, protein: 0.3, carbs: 99.5, fat: 0.0 }, // TACO 494: Açúcar, refinado
  { name: 'Mel', group: FoodGroup.SWEETS, calories: 309.2, protein: 0.0, carbs: 84.0, fat: 0.0 }, // TACO 507: Mel, de abelha
  { name: 'Chocolate ao leite', group: FoodGroup.SWEETS, calories: 539.6, protein: 7.2, carbs: 59.6, fat: 30.3 }, // TACO 495: Chocolate, ao leite
  { name: 'Café sem açúcar', group: FoodGroup.DRINKS, calories: 9.1, protein: 0.7, carbs: 1.5, fat: 0.1 }, // TACO 471: Café, infusão 10%
  { name: 'Suco de laranja natural', group: FoodGroup.DRINKS, calories: 32.7, protein: 0.7, carbs: 7.6, fat: 0.1 }, // TACO 215: Laranja, pêra, suco
  { name: 'Refrigerante de cola', group: FoodGroup.DRINKS, calories: 33.5, protein: 0.0, carbs: 8.7, fat: 0.0 }, // TACO 480: Refrigerante, tipo cola
];
