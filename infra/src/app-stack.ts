import * as path from 'path';
import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as lambdaNode from 'aws-cdk-lib/aws-lambda-nodejs';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as targets from 'aws-cdk-lib/aws-route53-targets';
import * as cert from 'aws-cdk-lib/aws-certificatemanager';
import { Construct } from 'constructs';

export interface AppStackProps extends cdk.StackProps {}

const getDomainName = (): string =>
  process.env.DOMAIN_NAME ?? 'example.com';

const getCertificateArn = (): string =>
  process.env.CERTIFICATE_ARN ??
  'arn:aws:acm:us-east-1:123456789012:certificate/example';

export class AppStack extends cdk.Stack {
  public readonly vpc: ec2.Vpc;
  public readonly dbCluster: rds.DatabaseCluster;
  public readonly bucket: s3.Bucket;
  public readonly lambdaFunction: lambdaNode.NodejsFunction;

  constructor(scope: Construct, id: string, props: AppStackProps) {
    super(scope, id, props);

    // VPC for the stack
    this.vpc = new ec2.Vpc(this, 'AppVpc', {
      maxAzs: 2,
      natGateways: 1,
      subnetConfiguration: [
        {
          cidrMask: 24,
          name: 'Public',
          subnetType: ec2.SubnetType.PUBLIC,
        },
        {
          cidrMask: 24,
          name: 'Private',
          subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
        },
        {
          cidrMask: 28,
          name: 'Isolated',
          subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
        },
      ],
    });

    // S3 Bucket for storage
    this.bucket = new s3.Bucket(this, 'AppBucket', {
      versioned: true,
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // PostgreSQL (RDS Aurora Serverless v2)
    const dbCredentials = rds.Credentials.fromGeneratedSecret('db-admin', {
      secretName: 'app/db-credentials',
    });

    this.dbCluster = new rds.DatabaseCluster(this, 'AppDatabase', {
      engine: rds.DatabaseClusterEngine.auroraPostgres({
        version: rds.AuroraPostgresEngineVersion.VER_15_4,
      }),
      writer: rds.ClusterInstance.serverlessV2('Writer', {}),
      readers: [rds.ClusterInstance.serverlessV2('Reader', {})],
      vpc: this.vpc,
      vpcSubnets: {
        subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
      },
      defaultDatabaseName: 'appdb',
      credentials: dbCredentials,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      storageEncrypted: true,
    });

    // Lambda Function (Node.js on Lambda)
    this.lambdaFunction = new lambdaNode.NodejsFunction(
      this,
      'AppFunction',
      {
        functionName: 'app-api-function',
        entry: path.join(__dirname, '../server/src/handlers/lambda.ts'),
        handler: 'handler',
        runtime: lambda.Runtime.NODEJS_20_X,
        memorySize: 512,
        timeout: cdk.Duration.seconds(30),
        environment: {
          DATABASE_HOST: this.dbCluster.clusterEndpoint.hostname,
          DATABASE_PORT: this.dbCluster.clusterEndpoint.port.toString(),
          DATABASE_NAME: 'appdb',
          DATABASE_SECRET_ARN: dbCredentials.secret!.secretArn,
          BUCKET_NAME: this.bucket.bucketName,
        },
        vpc: this.vpc,
        vpcSubnets: {
          subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
        },
        logRetention: logs.RetentionDays.ONE_WEEK,
      },
    );

    // Grant Lambda access to RDS and S3
    this.dbCluster.grantConnect(this.lambdaFunction, 'postgres');
    this.bucket.grantRead(this.lambdaFunction);
    this.bucket.grantWrite(this.lambdaFunction);

    // API Gateway
    const api = new apigateway.LambdaRestApi(this, 'AppApi', {
      handler: this.lambdaFunction,
      proxy: true,
      deployOptions: {
        stageName: 'prod',
        loggingLevel: apigateway.MethodLoggingLevel.INFO,
        dataTraceEnabled: true,
        throttlingRateLimit: 100,
        throttlingBurstLimit: 50,
      },
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowHeaders: ['Content-Type', 'Authorization', 'X-Amz-Date'],
      },
    });

    // Route53 - Hosted Zone
    const hostedZone = new route53.PublicHostedZone(this, 'AppHostedZone', {
      zoneName: getDomainName(),
    });

    // API Gateway custom domain with ACM certificate
    const certificate = cert.Certificate.fromCertificateArn(
      this,
      'ApiDomainCert',
      getCertificateArn(),
    );

    const domainName = api.addDomainName('ApiDomain', {
      domainName: `api.${getDomainName()}`,
      certificate,
      endpointType: apigateway.EndpointType.REGIONAL,
    });

    // Route53 Alias Record pointing to API Gateway
    new route53.ARecord(this, 'ApiAliasRecord', {
      zone: hostedZone,
      recordName: 'api',
      target: route53.RecordTarget.fromAlias(new targets.ApiGatewayDomain(domainName)),
    });

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway URL',
    });

    new cdk.CfnOutput(this, 'BucketName', {
      value: this.bucket.bucketName,
      description: 'S3 Bucket Name',
    });

    new cdk.CfnOutput(this, 'DatabaseEndpoint', {
      value: this.dbCluster.clusterEndpoint.hostname,
      description: 'RDS Database Endpoint',
    });
  }
}
