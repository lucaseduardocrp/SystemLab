import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

const running = (name: string) => `docker inspect ${name} -f '{{.State.Running}} {{.Config.Image}} {{.HostConfig.ReadonlyRootfs}}'`;

export const dockerImages: LabDefinition = {
  slug: 'docker-build-and-harden',
  version: 1,
  category: 'devsecops',
  difficulty: 'intermediate',
  minutes: 40,
  driver: 'qemu',
  title: t('Docker: construir e endurecer imagens', 'Docker: build and harden images'),
  summary: t('Construa uma imagem, rode o container sem privilégios e tire um segredo de dentro de outra.', 'Build an image, run the container without privileges and remove a secret baked into another one.'),
  objectives: [
    t('Escrever um Dockerfile e publicar uma porta', 'Write a Dockerfile and publish a port'),
    t('Rodar como usuário sem privilégios, com o disco somente leitura', 'Run as an unprivileged user with a read-only filesystem'),
    t('Achar e remover segredos gravados em uma imagem', 'Find and remove secrets baked into an image'),
  ],
  prerequisites: [t('Shell e portas TCP', 'Shell and TCP ports')],
  skills: ['container-k8s-security', 'devsecops-pipeline'],
  networks: [],
  nodes: [{
    name: 'builder',
    role: t('Servidor com Docker', 'Docker host'),
    ramMb: 2048,
    interfaces: [],
    setup: [
      'lab-docker',
      "mkdir -p /root/app /root/legacy && echo lab-app-v1 > /root/app/index.html",
      "printf 'FROM lab/base:1\\nENV API_KEY=sk_live_7c1d9e2f4a6b\\nCMD [\"sh\",\"-c\",\"sleep 3600\"]\\n' > /root/legacy/Dockerfile && docker build -q -t legacy:1 /root/legacy",
    ],
  }],
  missions: [
    {
      id: 'build',
      title: t('Sua primeira imagem', 'Your first image'),
      instructions: t(
        'Em `/root/app`, escreva um `Dockerfile` a partir de `lab/base:1` (não há internet) que sirva `index.html` com `httpd` na porta 8080. Construa como `app:1` e rode o container `web` publicando a porta 8080.',
        'In `/root/app`, write a `Dockerfile` based on `lab/base:1` (there is no internet) that serves `index.html` with `httpd` on port 8080. Build it as `app:1` and run a container named `web` publishing port 8080.',
      ),
      hints: [
        t('`httpd -f -p 8080 -h /www` mantém o servidor em primeiro plano.', '`httpd -f -p 8080 -h /www` keeps the server in the foreground.'),
        t('`docker run -d --name web -p 8080:8080 ...`', '`docker run -d --name web -p 8080:8080 ...`'),
      ],
      checks: [
        { kind: 'exec', id: 'web-image', title: t('O container web roda app:1', 'The web container runs app:1'), failure: t('Não há um container web em execução a partir de app:1.', 'There is no running web container from app:1.'), weight: 15, node: 'builder', run: running('web'), outputMatches: '^true app:1 ' },
        { kind: 'exec', id: 'web-http', title: t('A página responde na porta 8080', 'The page answers on port 8080'), failure: t('Nada responde em 127.0.0.1:8080 com o conteúdo de index.html.', 'Nothing answers on 127.0.0.1:8080 with the content of index.html.'), weight: 20, node: 'builder', run: 'wget -qO- -T 3 http://127.0.0.1:8080/', outputMatches: 'lab-app-v1' },
      ],
      solution: [{ node: 'builder', run: "cd /root/app && printf 'FROM lab/base:1\\nCOPY index.html /www/index.html\\nCMD [\"httpd\",\"-f\",\"-p\",\"8080\",\"-h\",\"/www\"]\\n' > Dockerfile && docker build -q -t app:1 . && docker run -d --name web -p 8080:8080 app:1 && sleep 2" }],
    },
    {
      id: 'harden',
      title: t('Sem root e somente leitura', 'No root, read only'),
      instructions: t(
        'Construa `app:2` com um `USER` que não seja root e rode o container `secure`, com o sistema de arquivos somente leitura, publicando a porta 8081 para a 8080 do container.',
        'Build `app:2` with a non-root `USER` and run a container named `secure`, with a read-only filesystem, publishing port 8081 to port 8080 of the container.',
      ),
      hints: [t('`USER 1000` basta; a opção do `docker run` é `--read-only`.', '`USER 1000` is enough; the `docker run` option is `--read-only`.')],
      checks: [
        { kind: 'exec', id: 'non-root', title: t('app:2 não usa root', 'app:2 does not use root'), failure: t('A imagem app:2 não existe ou ainda roda como root.', 'The app:2 image does not exist or still runs as root.'), weight: 15, node: 'builder', run: "docker image inspect app:2 -f 'user={{.Config.User}}'", outputMatches: '^user=(?!(0|root)?(:|$)).+' },
        { kind: 'exec', id: 'read-only', title: t('secure roda somente leitura', 'secure runs read only'), failure: t('O container secure não está rodando app:2 com o disco somente leitura.', 'The secure container is not running app:2 with a read-only filesystem.'), weight: 15, node: 'builder', run: running('secure'), outputMatches: '^true app:2 true' },
        { kind: 'exec', id: 'secure-http', title: t('A página responde na porta 8081', 'The page answers on port 8081'), failure: t('Nada responde em 127.0.0.1:8081.', 'Nothing answers on 127.0.0.1:8081.'), weight: 10, node: 'builder', run: 'wget -qO- -T 3 http://127.0.0.1:8081/', outputMatches: 'lab-app-v1' },
      ],
      solution: [{ node: 'builder', run: "cd /root/app && sed -i 's/^CMD/USER 1000\\nCMD/' Dockerfile && docker build -q -t app:2 . && docker run -d --name secure --read-only -p 8081:8080 app:2 && sleep 2" }],
    },
    {
      id: 'secret',
      title: t('O segredo dentro da imagem', 'The secret inside the image'),
      instructions: t(
        'A imagem `legacy:1` carrega uma chave de API. Grave a chave em `/root/leaked.txt` e construa `legacy:2`, a partir do Dockerfile em `/root/legacy`, sem a chave em lugar nenhum da imagem.',
        'The `legacy:1` image carries an API key. Write the key to `/root/leaked.txt` and build `legacy:2`, from the Dockerfile in `/root/legacy`, with the key nowhere in the image.',
      ),
      hints: [t('`docker image inspect` e `docker history` mostram o que foi gravado na construção.', '`docker image inspect` and `docker history` show what was recorded at build time.')],
      checks: [
        { kind: 'exec', id: 'leaked', title: t('A chave foi encontrada', 'The key was found'), failure: t('/root/leaked.txt não contém a chave exposta.', '/root/leaked.txt does not contain the exposed key.'), weight: 10, node: 'builder', run: 'grep -q sk_live_7c1d9e2f4a6b /root/leaked.txt' },
        { kind: 'exec', id: 'clean-image', title: t('legacy:2 sem segredo', 'legacy:2 has no secret'), failure: t('legacy:2 não existe ou ainda guarda a chave.', 'legacy:2 does not exist or still holds the key.'), weight: 15, node: 'builder', run: "docker image inspect legacy:2 >/dev/null && ! { docker image inspect legacy:2; docker history --no-trunc legacy:2; } | grep -q -e API_KEY -e sk_live" },
      ],
      solution: [{ node: 'builder', run: "docker image inspect legacy:1 -f '{{json .Config.Env}}' | grep -o 'sk_live_[0-9a-f]*' > /root/leaked.txt && sed -i '/^ENV API_KEY/d' /root/legacy/Dockerfile && docker build -q -t legacy:2 /root/legacy" }],
    },
  ],
};
