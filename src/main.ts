import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from '@common/filters/http-exception.filter';
import { TransformInterceptor } from '@common/interceptors/transform.interceptor';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new TransformInterceptor());

  app.enableCors({
    origin: true,
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
  });

  const config = new DocumentBuilder()
    .setTitle('智慧水务告警联动服务')
    .setDescription('供水务调度系统和巡检 App 调用的后端 API')
    .setVersion('1.0.0')
    .addBearerAuth()
    .addTag('设备接入', '设备管理、数据上报、阈值配置')
    .addTag('监测查询', '地图点位、历史曲线、实时数据')
    .addTag('告警中心', '告警生成、合并去重、关闭审核')
    .addTag('处置工单', '工单派发、改派、回执、升级')
    .addTag('值班排班', '排班管理、联系人匹配')
    .addTag('统计报表', '影响范围、报表查询、导出')
    .addTag('通知订阅', '消息触发、订阅、凭证管理')
    .addTag('认证', '用户登录、Token管理')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port);

  logger.log(`Application is running on: http://localhost:${port}`);
  logger.log(`API Docs: http://localhost:${port}/api/docs`);
}

bootstrap();
